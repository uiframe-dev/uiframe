/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode
} from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Portal, VisuallyHidden, cx, springs, tabStops, useReducedMotion } from "./core";
import { ToastCard, toastCardToneNames, useToastTimer, type ToastCardTone } from "./ToastCard";
import css from "./ToastStack.module.css";

export type ToastStackPosition = "bottom-left" | "bottom-center" | "bottom-right";
export type ToastStackOptions = {
  /** Reuse an id to change the toast already on screen. */
  id?: string;
  tone?: ToastCardTone;
  title: ReactNode;
  description?: ReactNode;
  /** One follow-up, such as Undo. The toast closes after it unless `keepOpen` is set. */
  action?: { label: string; onPress: (id: string) => void; keepOpen?: boolean };
  /** Milliseconds on screen. Defaults to the stack's duration; 0 keeps it until dismissed. Loading always waits. */
  duration?: number;
};
export type ToastStackItem = ToastStackOptions & { id: string; revision: number };
type Extra = Omit<ToastStackOptions, "title" | "tone">;

export type ToastStackQueue = {
  (options: ToastStackOptions | string): string;
  success: (title: ReactNode, options?: Extra) => string;
  error: (title: ReactNode, options?: Extra) => string;
  loading: (title: ReactNode, options?: Extra) => string;
  /** Changes a toast in place and restarts its timer. Does nothing when it has already gone. */
  update: (id: string, patch: Partial<Omit<ToastStackOptions, "id">>) => void;
  /** Closes one toast, or every toast when called without an id. */
  dismiss: (id?: string) => void;
  /** Shows a loading toast that turns into the result. The promise is returned untouched. */
  promise: <T>(work: Promise<T>, copy: {
    loading: ReactNode;
    success: ReactNode | ((value: T) => ReactNode);
    error: ReactNode | ((reason: unknown) => ReactNode);
  }) => Promise<T>;
  subscribe: (listener: () => void) => () => void;
  read: () => readonly ToastStackItem[];
};

/** A separate queue, for a panel that keeps its messages to itself. Pass it to a ToastStack as `queue`. */
export function createToastQueue(limit = 12): ToastStackQueue {
  let items: readonly ToastStackItem[] = [];
  let count = 0;
  const listeners = new Set<() => void>();
  const write = (next: readonly ToastStackItem[]) => { items = next; listeners.forEach(listener => listener()); };

  const add = (input: ToastStackOptions | string): string => {
    const options = typeof input === "string" ? { title: input } : input;
    const id = options.id ?? `toast-${++count}`;
    const old = items.find(item => item.id === id);
    const item = { ...options, id, revision: (old?.revision ?? 0) + 1 };
    write(old ? items.map(entry => entry.id === id ? item : entry) : [...items, item].slice(-limit));
    return id;
  };
  const update: ToastStackQueue["update"] = (id, patch) =>
    write(items.map(item => item.id === id ? { ...item, ...patch, revision: item.revision + 1 } : item));

  return Object.assign(add, {
    success: (title: ReactNode, options?: Extra) => add({ ...options, title, tone: "success" }),
    error: (title: ReactNode, options?: Extra) => add({ ...options, title, tone: "error" }),
    loading: (title: ReactNode, options?: Extra) => add({ ...options, title, tone: "loading" }),
    update,
    dismiss: (id?: string) => write(id === undefined ? [] : items.filter(item => item.id !== id)),
    promise: (<T,>(work: Promise<T>, copy: Parameters<ToastStackQueue["promise"]>[1]) => {
      const id = add({ title: copy.loading, tone: "loading" });
      const say = (part: unknown, value: unknown) => (typeof part === "function" ? part(value) : part) as ReactNode;
      work.then(
        value => update(id, { title: say(copy.success, value), tone: "success" }),
        reason => update(id, { title: say(copy.error, reason), tone: "error" })
      );
      return work;
    }) as ToastStackQueue["promise"],
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    read: () => items
  });
}

/** Raises a toast from anywhere: event handlers, data layers, outside React. Needs one <ToastStack /> on the page. */
export const toast: ToastStackQueue = createToastQueue();

export type ToastStackProps = {
  queue?: ToastStackQueue;
  label?: string;
  position?: ToastStackPosition;
  /** How many toasts show at once; the rest wait behind. */
  visible?: number;
  /** Base time on screen in ms. Warnings and errors stay 1.6 times longer. */
  duration?: number;
  /** Alt+T moves focus to the newest toast. */
  hotkey?: boolean;
  /** Pins the stack to the nearest positioned ancestor instead of the window. */
  contained?: boolean;
  className?: string;
};

const none: readonly ToastStackItem[] = [];
const gap = 10, peek = 12;

type CardProps = {
  item: ToastStackItem;
  depth: number;
  visible: number;
  open: boolean;
  paused: boolean;
  duration: number;
  offset: number;
  frontHeight: number;
  onHeight: (id: string, height: number) => void;
  onHold: (held: boolean) => void;
  onClose: (id: string) => void;
};

function StackedToast({ item, depth, visible, open, paused, duration, offset, frontHeight, onHeight, onHold, onClose }: CardProps) {
  const calm = !!useReducedMotion();
  const body = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(0);
  const [thrown, setThrown] = useState(false);
  const x = useMotionValue(0);
  const fade = useTransform(x, [0, 40, 260], [1, 1, 0]);
  const tone = item.tone ?? "info";
  const slow = tone === "warning" || tone === "error";
  const time = tone === "loading" ? 0 : item.duration ?? duration * (slow ? 1.6 : 1);
  const buried = depth >= visible;
  useToastTimer(time, paused || buried, () => onClose(item.id), item.revision);

  useLayoutEffect(() => {
    const node = body.current;
    if (!node) return;
    const measure = () => { setOwn(node.offsetHeight + 2); onHeight(item.id, node.offsetHeight + 2); };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [item.id, onHeight]);

  const height = open || depth === 0 ? own : frontHeight;
  const scale = open || calm ? 1 : 1 - Math.min(depth, visible) * .05;
  const y = open ? -offset : -Math.min(depth, visible - 1) * peek;
  const covered = !open && depth > 0;
  return (
    <motion.li
      className={css.item} style={{ zIndex: 100 - depth }}
      data-toast={item.id} inert={buried || covered || undefined}
      initial={{ opacity: 0, y: calm ? y : (own || 60) + 16, scale: 1, height: own || "auto" }}
      animate={{ opacity: buried ? 0 : 1, y, scale, height: height || "auto" }}
      exit={calm ? { opacity: 0 } : thrown ? { opacity: 0, transition: { duration: .24 } } : { opacity: 0, y: y + 12, scale: scale * .97 }}
      transition={calm ? { duration: 0, opacity: { duration: .12 } } : { ...springs.move, opacity: { duration: .18 } }}
    >
      <motion.div
        className={css.surface} data-covered={covered || undefined} style={{ x, opacity: fade }}
        drag={calm || covered ? false : "x"} dragSnapToOrigin dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: .08, right: 1 }}
        onDragStart={() => onHold(true)}
        onDragEnd={(_, info) => {
          onHold(false);
          if (info.offset.x > 80 || info.velocity.x > 480) {
            // Leaves from where it was let go, at the speed it was thrown.
            setThrown(true);
            animate(x, 420, { ...springs.move, velocity: info.velocity.x });
            onClose(item.id);
          }
        }}
      >
        <div ref={body} className={css.body}>
          <ToastCard
            tone={tone} title={item.title} description={item.description}
            action={item.action && {
              label: item.action.label,
              onPress: () => { item.action?.onPress(item.id); if (!item.action?.keepOpen) onClose(item.id); }
            }}
            onDismiss={() => onClose(item.id)}
          />
        </div>
      </motion.div>
    </motion.li>
  );
}

export function ToastStack({
  queue = toast, label = "Notifications", position = "bottom-right", visible = 3, duration = 5000,
  hotkey = true, contained = false, className
}: ToastStackProps) {
  const items = useSyncExternalStore(queue.subscribe, queue.read, () => none);
  const newest = [...items].reverse();
  const region = useRef<HTMLElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const control = useRef<{ node: Element; id?: string } | null>(null);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [touched, setTouched] = useState(false);
  const [held, setHeld] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const open = hover || focus || touched || held;

  const [onHeight] = useState(() => (id: string, height: number) =>
    setHeights(now => now[id] === height ? now : { ...now, [id]: height }));

  // An emptied stack forgets that it was open: no pointerleave or blur arrives when the node under them is removed.
  useEffect(() => {
    if (!items.length) { setHover(false); setFocus(false); setTouched(false); setHeights({}); }
  }, [items.length]);

  // An action that is gone once it was pressed (a loading toast updated without it) leaves without a blur. Focus goes on to that
  // toast's dismiss button, so the stack is not left open and paused with nobody in it.
  useEffect(() => {
    const last = control.current;
    if (!last || last.node.isConnected) return;
    control.current = null;
    setFocus(false);
    if (document.activeElement !== document.body) return;
    const card = Array.from(region.current?.querySelectorAll<HTMLElement>("[data-toast]") ?? []).find(li => li.dataset.toast === last.id);
    const stop = card && tabStops(card).at(-1), from = back.current;
    if (!stop) return;
    stop.focus({ preventScroll: true });
    // That focus came from nowhere; the way back is still where the reader was before the toast.
    back.current = from;
  });

  // Announce only what is new or changed. The text lives in regions that are always mounted.
  const seen = useRef(new Map<string, number>());
  const [spoken, setSpoken] = useState<{ polite: ReactNode; urgent: ReactNode; key: number }>({ polite: null, urgent: null, key: 0 });
  useEffect(() => {
    const fresh = items.filter(item => seen.current.get(item.id) !== item.revision);
    seen.current = new Map(items.map(item => [item.id, item.revision]));
    if (!items.length) { setSpoken(now => ({ ...now, polite: null, urgent: null })); return; }
    if (!fresh.length) return;
    const say = (list: ToastStackItem[]) => list.map(item =>
      <span key={item.id + item.revision}>{toastCardToneNames[item.tone ?? "info"]}: {item.title} {item.description} </span>);
    const urgent = fresh.filter(item => item.tone === "error"), polite = fresh.filter(item => item.tone !== "error");
    setSpoken(now => ({
      key: now.key + 1, urgent: urgent.length ? say(urgent) : null, polite: polite.length ? say(polite) : null
    }));
  }, [items]);

  useEffect(() => {
    if (!hotkey) return;
    function key(event: KeyboardEvent) {
      if (event.code !== "KeyT" || !event.altKey || event.ctrlKey || event.metaKey) return;
      const front = region.current?.querySelector<HTMLElement>("li:not([inert])");
      const stop = front && tabStops(front)[0];
      if (!stop) return;
      event.preventDefault();
      stop.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
      // A focus set by script after a click does not count as keyboard focus everywhere, so the stack opens here.
      setFocus(true);
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [hotkey]);

  useEffect(() => {
    if (!touched) return;
    const press = (event: PointerEvent) => { if (!region.current?.contains(event.target as Node)) setTouched(false); };
    document.addEventListener("pointerdown", press);
    return () => document.removeEventListener("pointerdown", press);
  }, [touched]);

  function close(id: string) {
    const from = document.activeElement?.closest<HTMLElement>("[data-toast]");
    if (from?.dataset.toast === id && region.current?.contains(from)) {
      const at = newest.findIndex(item => item.id === id);
      const heir = newest[at + 1] ?? newest[at - 1];
      const node = heir && Array.from(region.current.querySelectorAll<HTMLElement>("[data-toast]")).find(li => li.dataset.toast === heir.id);
      const stop = node && tabStops(node).at(-1);
      stop?.focus({ preventScroll: true });
      // A tucked toast is inert and refuses focus, so the way back is where focus came from.
      if ((!stop || document.activeElement !== stop) && back.current?.isConnected) back.current.focus({ preventScroll: true });
    }
    queue.dismiss(id);
  }

  const front = newest[0];
  const frontHeight = (front && heights[front.id]) || 46;
  let run = 0;
  const offsets = newest.map(item => { const at = run; run += (heights[item.id] ?? 46) + gap; return at; });
  const shown = Math.min(newest.length, visible);
  const total = !shown ? 0 : open
    ? offsets[shown - 1] + (heights[newest[shown - 1].id] ?? 46)
    : frontHeight + (shown - 1) * peek;

  const stack = (
    <section
      ref={region} className={cx(css.region, contained && css.contained, className)} data-position={position}
      aria-label={label} aria-keyshortcuts={hotkey ? "Alt+T" : undefined}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHover(true); }}
      onPointerLeave={() => setHover(false)}
      onClick={event => { if ((event.nativeEvent as PointerEvent).pointerType === "touch") setTouched(true); }}
      onFocus={event => {
        control.current = { node: event.target, id: event.target.closest<HTMLElement>("[data-toast]")?.dataset.toast };
        if (!focus && !event.currentTarget.contains(event.relatedTarget)) back.current = event.relatedTarget as HTMLElement | null;
        if (event.target.matches(":focus-visible")) setFocus(true);
      }}
      onBlur={event => { control.current = null; if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false); }}
      onKeyDown={event => {
        const id = (event.target as HTMLElement).closest<HTMLElement>("[data-toast]")?.dataset.toast;
        if (event.key !== "Escape" || !id) return;
        event.preventDefault();
        event.stopPropagation();
        close(id);
      }}
    >
      <VisuallyHidden role="status"><span key={spoken.key}>{spoken.polite}</span></VisuallyHidden>
      <VisuallyHidden role="alert"><span key={spoken.key}>{spoken.urgent}</span></VisuallyHidden>
      <ol className={css.list} style={{ height: total }}>
        <AnimatePresence>
          {newest.map((item, depth) => (
            <StackedToast key={item.id} item={item} depth={depth} visible={visible} open={open} paused={open}
              duration={duration} offset={offsets[depth]} frontHeight={frontHeight}
              onHeight={onHeight} onHold={setHeld} onClose={close} />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
  return contained ? stack : <Portal>{stack}</Portal>;
}

export default ToastStack;
