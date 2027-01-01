/* UIFrame. MIT licence. */
"use client";

import {
  useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type CSSProperties, type FocusEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode
} from "react";
import { animate, motion, useMotionValue, usePresence, useTransform } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { cx, glyph, springs, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import { DialogLayer, DialogText, useDialogLayer } from "./DialogLayer";
import css from "./BottomSheet.module.css";

export type BottomSheetProps = {
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Content, or a function that receives `close`. */
  children?: ReactNode | ((close: () => void) => ReactNode);
  /** Resting heights as fractions of the viewport, for example [0.45, 0.9], or "content" for one height that fits what is inside. */
  snapPoints?: readonly number[] | "content";
  /** Index of the snap point it opens at, counted from the smallest. */
  defaultSnap?: number;
  onSnapChange?: (index: number) => void;
  closeLabel?: string;
  className?: string;
};

type SheetProps = Omit<BottomSheetProps, "trigger" | "open" | "defaultOpen" | "onOpenChange"> & { onClose: () => void };

/** Surface kept below the screen edge, so pulling the sheet up never uncovers a gap. */
const SPARE = 160;
/** Travel past the edge that also hides the shadow. */
const CLEAR = 40;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
/** Pulling past the top gets heavier the further it goes. */
const resist = (past: number) => 120 * (1 - 1 / (past / 220 + 1));

function Sheet({
  onClose, title, description, children, snapPoints = [.45, .9], defaultSnap = 0, onSnapChange, closeLabel = "Close sheet", className
}: SheetProps) {
  const ref = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const id = useId();
  const calm = useReducedMotion();
  const [here, remove] = usePresence();
  const { layer, surface } = useDialogLayer(ref, onClose);
  const fits = snapPoints === "content";
  const key = snapPoints === "content" ? "1" : snapPoints.join();
  const stops = useMemo(() => key.split(",").map(Number).filter(stop => stop > 0 && stop <= 1).sort((a, b) => a - b), [key]);
  const top = Math.max(0, stops.length - 1);
  const [level, setLevel] = useState(() => clamp(defaultSnap, 0, top));
  const [scrolled, setScrolled] = useState(false);
  const [dragging, setDragging] = useState(false);
  const live = useRef(level);
  const tall = useRef(0);
  const placed = useRef(false);
  const hold = useRef<{ from: number; at: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);
  // How far the sheet sits below its tallest position. Everything visual follows this one value.
  const y = useMotionValue(5000);

  const rest = useCallback((index: number) => tall.current * (1 - (stops[index] ?? 1) / (stops[top] ?? 1)), [stops, top]);
  const away = () => tall.current + CLEAR;
  const dim = useTransform(y, now => {
    const low = rest(0);
    return tall.current ? clamp(1 - (now - low) / (away() - low), 0, 1) : 0;
  });

  const glide = useCallback((target: number) => {
    if (calm) y.jump(target);
    else animate(y, target, { ...springs.settle, restDelta: 1, restSpeed: 10 });
  }, [calm, y]);

  const settle = useCallback((index: number) => {
    if (index !== live.current) {
      live.current = index;
      setLevel(index);
      onSnapChange?.(index);
      if (index !== top) body.current?.scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" });
    }
    glide(rest(index));
  }, [calm, glide, onSnapChange, rest, top]);

  // Entering, leaving and a reopen in mid-exit all steer the same value from wherever it is.
  useLayoutEffect(() => {
    tall.current = (ref.current?.offsetHeight ?? SPARE) - SPARE;
    if (here) {
      if (!placed.current) { placed.current = true; y.jump(away()); }
      glide(rest(live.current));
      return;
    }
    // One frame later: AnimatePresence only listens for removals after this commit.
    if (calm) { const frame = requestAnimationFrame(remove); return () => cancelAnimationFrame(frame); }
    let stale = false;
    animate(y, away(), { ...springs.settle, restDelta: 2, restSpeed: 40 }).then(() => { if (!stale) remove(); });
    return () => { stale = true; };
  }, [here]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rotation and mobile toolbars change the viewport height; the sheet stays on its snap point.
  useEffect(() => {
    const node = ref.current;
    if (!node || !here) return;
    const watch = new ResizeObserver(() => {
      const next = node.offsetHeight - SPARE;
      if (next === tall.current) return;
      tall.current = next;
      if (!hold.current) y.jump(rest(live.current));
    });
    watch.observe(node);
    return () => watch.disconnect();
  }, [here, rest, y]);

  const take = useCallback((at: number) => {
    y.stop();
    hold.current = { from: Math.max(0, y.get()), at, moved: false };
  }, [y]);
  const pull = useCallback((at: number) => {
    const grip = hold.current;
    if (!grip) return false;
    if (!grip.moved && Math.abs(at - grip.at) < 4) return false;
    if (!grip.moved) { grip.moved = true; setDragging(true); }
    const next = grip.from + at - grip.at;
    y.set(next < 0 ? -resist(-next) : next);
    return true;
  }, [y]);
  const drop = useCallback(() => {
    const grip = hold.current;
    hold.current = null;
    if (!grip) return;
    setDragging(false);
    if (!grip.moved) { glide(rest(live.current)); return; }
    justDragged.current = true;
    setTimeout(() => { justDragged.current = false; }, 0);
    const now = y.get(), speed = now < 0 ? 0 : y.getVelocity(), aim = now + speed * .2;
    // Candidates run from closed (-1) to the tallest; the release coasts to whichever is nearest.
    const place = (index: number) => index < 0 ? away() : rest(index);
    let best = -1;
    for (let index = 0; index <= top; index++) if (Math.abs(place(index) - aim) < Math.abs(place(best) - aim)) best = index;
    if (Math.abs(speed) > 350 && best === live.current) best = clamp(best + (speed < 0 ? 1 : -1), -1, top);
    if (best < 0) onClose();
    else settle(best);
  }, [glide, onClose, rest, settle, top, y]);

  function down(event: ReactPointerEvent<HTMLElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    if ((event.target as Element).closest("a, input, select, textarea, button:not([data-grip])")) return;
    take(event.clientY);
    // A fast flick can leave the header before its first move arrives, so the window follows until the header has captured it.
    const header = event.currentTarget, pointer = event.pointerId;
    const outside = (next: PointerEvent) => next.pointerId === pointer && !header.contains(next.target as Node);
    const follow = (next: PointerEvent) => {
      if (outside(next) && pull(next.clientY) && header.isConnected && next.buttons) header.setPointerCapture(pointer);
    };
    const finish = (next: PointerEvent) => {
      if (next.pointerId !== pointer) return;
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerup", finish);
      window.removeEventListener("pointercancel", finish);
      if (outside(next)) drop();
    };
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerup", finish);
    window.addEventListener("pointercancel", finish);
  }
  function move(event: ReactPointerEvent<HTMLElement>) {
    // Captured only once it really moves, so a plain press still clicks the grip.
    if (pull(event.clientY) && !event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
  }

  // A finger on the content moves the sheet until it is fully open. After that the content scrolls,
  // and pulling down from its top takes hold of the sheet again.
  useEffect(() => {
    const node = body.current;
    if (!node) return;
    let origin: { x: number; y: number } | null = null, mode: "undecided" | "sheet" | "scroll" = "undecided";
    const start = (event: TouchEvent) => {
      const touch = event.touches[0];
      origin = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      mode = "undecided";
    };
    const slide = (event: TouchEvent) => {
      if (!origin) return;
      const touch = event.touches[0], dx = touch.clientX - origin.x, dy = touch.clientY - origin.y;
      if (mode === "undecided") {
        if (Math.hypot(dx, dy) < 4) return;
        const upright = Math.abs(dy) >= Math.abs(dx);
        mode = upright && (live.current !== top || (node.scrollTop <= 0 && dy > 0)) ? "sheet" : "scroll";
        if (mode === "sheet") take(touch.clientY);
      }
      if (mode !== "sheet") return;
      if (event.cancelable) event.preventDefault();
      pull(touch.clientY);
    };
    const end = () => { if (mode === "sheet") drop(); origin = null; mode = "undecided"; };
    node.addEventListener("touchstart", start, { passive: true });
    node.addEventListener("touchmove", slide, { passive: false });
    node.addEventListener("touchend", end);
    node.addEventListener("touchcancel", end);
    return () => {
      node.removeEventListener("touchstart", start);
      node.removeEventListener("touchmove", slide);
      node.removeEventListener("touchend", end);
      node.removeEventListener("touchcancel", end);
    };
  }, [drop, pull, take, top]);

  function step(event: KeyboardEvent) {
    const to = { ArrowUp: level + 1, ArrowDown: level - 1, Home: 0, End: top }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    settle(clamp(to, 0, top));
  }
  // With focus on the sheet itself, reading keys open it first and then scroll the content.
  function read(event: KeyboardEvent) {
    const node = body.current;
    if (!node || (event.target !== ref.current && event.target !== node)) return;
    const way = ["ArrowDown", "PageDown"].includes(event.key) || (event.key === " " && !event.shiftKey) ? 1
      : ["ArrowUp", "PageUp"].includes(event.key) || event.key === " " ? -1 : 0;
    if (!way) return;
    event.preventDefault();
    if (way > 0 && level !== top) { settle(top); return; }
    node.scrollBy({ top: way * (event.key.startsWith("Arrow") ? 48 : node.clientHeight * .85), behavior: calm ? "instant" : "smooth" });
  }
  function reveal(event: FocusEvent) {
    if (level !== top && event.target.getBoundingClientRect().bottom > window.innerHeight - 8) settle(top);
  }

  const full = level === top;
  return (
    <div className={css.layer} {...layer}>
      <motion.div className={css.scrim} aria-hidden="true" style={{ opacity: dim }} />
      <motion.div
        {...surface} ref={ref} role="dialog" className={cx(css.sheet, className)} onKeyDown={read}
        aria-labelledby={id + "-title"} aria-describedby={description ? id + "-text" : undefined}
        style={{ y, "--reach": stops[top] ?? 1, "--spare": SPARE + "px" } as unknown as CSSProperties}
        data-fits={fits || undefined} data-full={full || undefined} data-dragging={dragging || undefined} data-scrolled={scrolled || undefined}
      >
        <header className={css.head} onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
          {top > 0
            ? (
              <button
                type="button" data-grip="" className={css.grip} aria-label={full ? "Collapse sheet" : "Expand sheet"} aria-expanded={full}
                onClick={() => { if (!justDragged.current) settle(full ? 0 : top); }} onKeyDown={step}
              ><span className={css.bar} /></button>
            )
            : <span className={css.grip} aria-hidden="true"><span className={css.bar} /></span>}
          <h2 id={id + "-title"} className={css.title}><DialogText>{title}</DialogText></h2>
          {description && <p id={id + "-text"} className={css.text}><DialogText>{description}</DialogText></p>}
        </header>
        <div
          ref={body} className={css.body} onFocus={reveal}
          onScroll={event => setScrolled(event.currentTarget.scrollTop > 1)}
          onWheel={event => { if (!full && event.deltaY > 4 && !hold.current) settle(top); }}
        >{typeof children === "function" ? children(onClose) : children}</div>
        <Button variant="ghost" size="sm" iconOnly className={css.close} aria-label={closeLabel} onClick={onClose}>
          <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
        </Button>
        {top > 0 && <VisuallyHidden role="status">{`Sheet at ${Math.round((stops[level] ?? 1) * 100)}% height`}</VisuallyHidden>}
      </motion.div>
    </div>
  );
}

/** A sheet that rises from the bottom edge, rests at one or more heights and follows the finger between them. */
export function BottomSheet({ trigger, open, defaultOpen = false, onOpenChange, ...sheet }: BottomSheetProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  return (
    <DialogLayer trigger={trigger} open={shown} onOpen={() => setShown(true)}>
      <Sheet key="sheet" {...sheet} onClose={() => setShown(false)} />
    </DialogLayer>
  );
}

export default BottomSheet;
