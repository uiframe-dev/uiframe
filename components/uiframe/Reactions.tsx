/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, SmilePlusIcon } from "@hugeicons/core-free-icons";
import { AnimatePresence, LayoutGroup, animate, motion } from "motion/react";
import { Tooltip } from "./Tooltip";
import { cx, glyph, Portal, springs, useAnchored, useControllable, useDismiss, useRoving, VisuallyHidden, useReducedMotion } from "./core";
import css from "./Reactions.module.css";

export type ReactionsOption = {
  id: string;
  /** What the reaction means, in a word or two. */
  label: string;
  /** An icon or an emoji. An icon takes the text colour and fills in once the viewer has joined. */
  symbol: ReactNode;
};

export type ReactionsCount = {
  id: string;
  /** Everyone who chose it, the viewer included. */
  count: number;
  /** The viewer is one of them. */
  mine: boolean;
};

export type ReactionsProps = {
  /** Every reaction the picker offers, in order. */
  options: readonly ReactionsOption[];
  value?: readonly ReactionsCount[];
  defaultValue?: readonly ReactionsCount[];
  onChange?: (value: readonly ReactionsCount[], change: { id: string; mine: boolean }) => void;
  /** Accessible name of the bar. */
  label?: string;
  disabled?: boolean;
  className?: string;
};

const none: readonly ReactionsCount[] = [];
const people = (count: number) => `${count} ${count === 1 ? "reaction" : "reactions"}`;

export function Reactions({
  options, value, defaultValue = none, onChange, label = "Reactions", disabled = false, className
}: ReactionsProps) {
  const [list, setList] = useControllable<readonly ReactionsCount[]>(value, defaultValue);
  const calm = !!useReducedMotion();
  const group = useId();
  const bar = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLButtonElement>(null);
  const picker = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [news, setNews] = useState("");
  const refocus = useRef<string | null>(null);
  const frame = useRef<HTMLDivElement>(null);

  const shown = list.flatMap(item => {
    const option = options.find(entry => entry.id === item.id);
    return option && item.count > 0 ? [{ ...item, option }] : [];
  });

  useRowGlide(frame, bar, shown.map(item => item.id + item.count).join(), calm);

  const place = useAnchored(add, picker, open, { side: "top", gap: 8 });
  const placed = place.style.visibility !== "hidden";
  useDismiss(open, reason => {
    setOpen(false);
    if (reason === "escape") add.current?.focus();
  }, [add, picker]);

  // A pill that goes away while focused passes focus to its neighbour, or to the add button.
  useLayoutEffect(() => {
    const target = refocus.current;
    if (target === null) return;
    refocus.current = null;
    const pills = Array.from(bar.current?.querySelectorAll<HTMLElement>("[data-reaction]") ?? []);
    (pills.find(node => node.dataset.reaction === target) ?? add.current)?.focus();
  }, [list]);

  function toggle(id: string) {
    const option = options.find(entry => entry.id === id);
    if (!option) return;
    const before = list.find(item => item.id === id && item.count > 0);
    const mine = !before?.mine;
    const count = Math.max(0, (before?.count ?? 0) + (mine ? 1 : -1));
    const next = before
      ? list.flatMap(item => item.id !== id ? [item] : count > 0 ? [{ id, count, mine }] : [])
      : [...list.filter(item => item.id !== id), { id, count, mine }];
    const active = document.activeElement as HTMLElement | null;
    if (count === 0 && active?.dataset.reaction === id) {
      const index = shown.findIndex(item => item.id === id);
      refocus.current = (shown[index + 1] ?? shown[index - 1])?.id ?? "";
    }
    setList(next);
    onChange?.(next, { id, mine });
    setNews(`${mine ? "Added" : "Removed"} ${option.label}${count > 0 ? `, ${people(count)}` : ""}`);
  }

  return (
    <div ref={frame} role="group" aria-label={label} className={cx(css.frame, className)}>
      <div ref={bar} className={css.bar}>
        <LayoutGroup id={group}>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map(({ id, count, mine, option }) => (
              <Tooltip key={id} content={option.label} delay={400}>
                <motion.button
                  type="button" data-reaction={id} className={css.pill} disabled={disabled}
                  layout={calm ? false : "position"} aria-pressed={mine}
                  aria-label={`${option.label}, ${people(count)}${mine ? ", including yours" : ""}`}
                  initial={{ opacity: 0, scale: calm ? 1 : .9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: calm ? 1 : .9, transition: { duration: calm ? 0 : .12 } }}
                  transition={calm ? { duration: 0 } : { ...springs.move, opacity: { duration: .14 } }}
                  onClick={() => toggle(id)}
                >
                  <Bump on={mine} calm={calm}>{option.symbol}</Bump>
                  <Digits value={count} calm={calm} />
                </motion.button>
              </Tooltip>
            ))}
            <motion.span key="add" layout={calm ? false : "position"} className={css.addSlot} transition={calm ? { duration: 0 } : springs.move}>
              <Tooltip content="Add reaction" delay={400}>
                <button
                  ref={add} type="button" className={css.add} disabled={disabled}
                  aria-label="Add reaction" aria-haspopup="dialog" aria-expanded={open}
                  onPointerEnter={event => { if (open) event.preventDefault(); }} onClick={() => setOpen(!open)}
                >
                  <span className={css.swap} data-open={open || undefined}>
                    <HugeiconsIcon {...glyph} icon={SmilePlusIcon} size={17} /><HugeiconsIcon {...glyph} icon={Cancel01Icon} size={17} />
                  </span>
                </button>
              </Tooltip>
            </motion.span>
          </AnimatePresence>
        </LayoutGroup>
      </div>

      <VisuallyHidden role="status">{news}</VisuallyHidden>

      <Portal>
        <AnimatePresence>
          {open && (
            <motion.div
              ref={picker} role="dialog" aria-label="Add reaction" className={css.picker} style={place.style}
              initial={{ opacity: 0, scale: calm ? 1 : .94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: calm ? 0 : .1 } }}
              transition={calm ? { duration: 0 } : { ...springs.snap, opacity: { duration: .14 } }}
              onKeyDown={event => {
                if (event.key === "Tab") { event.preventDefault(); setOpen(false); add.current?.focus(); }
              }}
            >
              <Tray
                options={options} calm={calm} ready={placed}
                mine={shown.filter(item => item.mine).map(item => item.id)}
                onPick={id => { toggle(id); setOpen(false); add.current?.focus({ preventScroll: true }); }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}

/** When a change adds or removes a line of pills, what is below slides to its new place instead of jumping. */
function useRowGlide(frame: RefObject<HTMLElement | null>, bar: RefObject<HTMLElement | null>, content: string, calm: boolean) {
  const changed = useRef(-Infinity);
  const first = useRef(content);
  useLayoutEffect(() => { if (content !== first.current) { first.current = content; changed.current = performance.now(); } }, [content]);
  useEffect(() => {
    const outer = frame.current, inner = bar.current;
    if (!outer || !inner || typeof ResizeObserver === "undefined") return;
    let before = inner.offsetHeight;
    let glide: { stop: () => void } | null = null;
    const rest = () => { glide = null; outer.style.height = ""; };
    const watch = new ResizeObserver(() => {
      const to = inner.offsetHeight;
      if (to === before) return;
      const from = glide ? outer.offsetHeight : before;
      before = to;
      glide?.stop();
      // Only a change of pills glides. A resized window or a late font just takes its new height.
      if (calm || performance.now() - changed.current > 700) { rest(); return; }
      outer.style.height = from + "px";
      glide = animate(from, to, { ...springs.move, onUpdate: now => { outer.style.height = now + "px"; }, onComplete: rest });
    });
    watch.observe(inner);
    return () => { watch.disconnect(); glide?.stop(); rest(); };
  }, [frame, bar, calm]);
}

/** The symbol gives one small nod when the viewer joins in. */
function Bump({ on, calm, children }: { on: boolean; calm: boolean; children: ReactNode }) {
  const node = useRef<HTMLSpanElement>(null);
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current && !calm) {
      node.current?.animate?.([{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], { duration: 260, easing: "cubic-bezier(.22, 1, .36, 1)" });
    }
    was.current = on;
  }, [on, calm]);
  return <span ref={node} className={css.symbol} aria-hidden="true">{children}</span>;
}

function Digits({ value, calm }: { value: number; calm: boolean }) {
  const [last, setLast] = useState({ value, way: 1 });
  if (last.value !== value) setLast({ value, way: value > last.value ? 1 : -1 });
  const roll = {
    from: (way: number) => ({ opacity: 0, y: calm ? 0 : 8 * way }),
    here: { opacity: 1, y: 0 },
    gone: (way: number) => ({ opacity: 0, y: calm ? 0 : -8 * way })
  };
  return (
    <span className={css.count} aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout" custom={last.way}>
        <motion.span key={value} custom={last.way} variants={roll} initial="from" animate="here" exit="gone"
          transition={{ duration: calm ? 0 : .18, ease: [.16, 1, .3, 1] }}>{value}</motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Every option, with one highlight that glides to the current one and a caption that names it. */
function Tray({ options, mine, calm, ready, onPick }: {
  options: readonly ReactionsOption[]; mine: string[]; calm: boolean; ready: boolean; onPick: (id: string) => void;
}) {
  const [{ active, glide }, setActive] = useState({ active: options[0]?.id, glide: false });
  const pointed = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const roving = useRoving({ selector: "button", orientation: "both" });
  const mark = useId();
  // A hidden element cannot take focus, so this waits until the picker has its place.
  useEffect(() => { if (ready) root.current?.querySelector("button")?.focus({ preventScroll: true }); }, [ready]);
  const current = options.find(option => option.id === active);
  // On a phone the options wrap into even rows of at most six, so none is left alone on the last one.
  const columns = Math.ceil(options.length / Math.ceil(options.length / 6));
  return (
    <>
      <div ref={root} role="toolbar" aria-label="Reactions" className={css.options} style={{ "--columns": columns } as CSSProperties} onKeyDown={event => { pointed.current = false; roving(event); }}>
        {options.map(option => (
          <button
            key={option.id} type="button" className={css.option} tabIndex={option.id === active ? 0 : -1}
            aria-label={option.label} aria-pressed={mine.includes(option.id)}
            onFocus={() => { if (option.id !== active) setActive({ active: option.id, glide: pointed.current }); }}
            onPointerMove={event => { if (event.pointerType !== "mouse") return; pointed.current = true; if (option.id !== active) setActive({ active: option.id, glide: true }); }}
            onClick={() => onPick(option.id)}
          >
            {option.id === active && (
              <motion.span className={css.highlight} layoutId={calm ? undefined : mark} transition={glide ? springs.snap : { duration: 0 }} />
            )}
            <span className={css.symbol} aria-hidden="true">{option.symbol}</span>
          </button>
        ))}
      </div>
      <p className={css.caption} aria-hidden="true">
        <span key={active} className={css.name}>{current?.label}{current && mine.includes(current.id) ? ", yours" : ""}</span>
      </p>
    </>
  );
}

export default Reactions;
