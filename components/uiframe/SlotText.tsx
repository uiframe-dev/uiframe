/* UIFrame. MIT licence. */
"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, useMediaQuery, VisuallyHidden, useIsoLayoutEffect } from "./core";
import css from "./SlotText.module.css";

export type SlotTextProps = {
  value: string | number;
  /** Formats a number. Defaults to grouped digits, 12,480. */
  format?: (value: number) => string;
  /** Seconds the first reel turns. */
  duration?: number;
  /** Seconds between one reel landing and the next, left to right. */
  stagger?: number;
  /** Extra full turns before landing. 0 rolls straight to the new character. */
  spins?: number;
  /** The end reels are matched from when the length changes. Numbers default to end, text to start. */
  align?: "start" | "end";
  /** Reads each new value to screen readers, politely. Use it when the change was not the reader's own action. */
  announce?: boolean;
  className?: string;
};

type Turn = { cells: string[]; from: number; to: number };

/** Height of one cell in em, taller than the line so a landed character never shows its neighbours. Matches .cell. */
const PITCH = 1.6;
const LAND = "cubic-bezier(.14, .78, .18, 1)";

const wheels = ["0123456789", "abcdefghijklmnopqrstuvwxyz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const wheelOf = (char: string) => char ? wheels.find(wheel => wheel.includes(char)) : undefined;
const place = (index: number) => `translateY(${(-index * PITCH).toFixed(4)}em)`;

/** Every character the reel passes on its way. Digits count through the wheel in the direction the number moved;
 *  letters pass a fixed shuffle of their alphabet; anything else goes straight there. */
function route(from: string, to: string, spins: number, up: boolean, order: number): string[] {
  const wheel = wheelOf(to);
  if (from === to) return [to];
  if (!wheel) return [from, to];
  const size = wheel.length, end = wheel.indexOf(to);
  if (size === 10) {
    const start = wheelOf(from) === wheel ? wheel.indexOf(from) : up ? 0 : 9;
    const steps = spins * size + ((up ? end - start : start - end) + size) % size;
    const path = Array.from({ length: steps + 1 }, (_, i) => wheel[(start + (up ? i : -i) + size * (spins + 1)) % size]);
    return wheelOf(from) === wheel ? path : [from, ...path];
  }
  const between = Array.from({ length: 2 + spins * 5 }, (_, i) => wheel[(end + 7 * (i + 1) + order * 5) % size]);
  return [from, ...between, to];
}

/** A rising value turns upward and a falling one downward, so the strip is laid out in the matching order. */
function lay(path: string[], up: boolean, drift = 0): Turn {
  const last = path.length - 1;
  return up ? { cells: path, from: drift, to: last } : { cells: [...path].reverse(), from: last + drift, to: 0 };
}

function Reel({ char, order, up, spins, time, entering }: {
  char: string; order: number; up: boolean; spins: number; time: number; entering: boolean;
}) {
  const strip = useRef<HTMLSpanElement>(null);
  const sizer = useRef<HTMLSpanElement>(null);
  const shown = useRef(char);
  const width = useRef(0);
  const [turn, setTurn] = useState<Turn>(() => lay(entering ? route("", char, spins, up, order) : [char], up));

  // A new character: continue from the cell that is on screen now, including how far it has already moved.
  useIsoLayoutEffect(() => {
    if (shown.current === char) return;
    shown.current = char;
    const node = strip.current;
    const cell = (node?.firstElementChild as HTMLElement | null)?.offsetHeight ?? 0;
    const now = node && cell ? -new DOMMatrix(getComputedStyle(node).transform).m42 / cell : turn.to;
    const index = Math.max(0, Math.min(turn.cells.length - 1, Math.round(now)));
    setTurn(lay(route(turn.cells[index], char, spins, up, order), up, now - index));
  }, [char]);

  useIsoLayoutEffect(() => {
    const node = strip.current;
    if (!node || turn.from === turn.to || typeof node.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Blur follows speed: strongest while the reel is fast, gone well before it lands.
    const smear = Math.min(2, Math.abs(turn.to - turn.from) * .25);
    const spin = node.animate([{ transform: place(turn.from) }, { transform: place(turn.to) }], { duration: time, easing: LAND });
    const haze = node.animate([{ filter: `blur(${smear}px)` }, { filter: "blur(0)", offset: .5 }, { filter: "blur(0)" }], { duration: time });
    // At rest one cell is enough.
    spin.onfinish = () => setTurn({ cells: [turn.cells[turn.to]], from: 0, to: 0 });
    return () => { spin.onfinish = null; spin.cancel(); haze.cancel(); };
  }, [turn]);

  // The slot takes the width of its new character gradually, so the rest of the word slides instead of jumping.
  useIsoLayoutEffect(() => {
    const node = sizer.current;
    if (!node) return;
    const from = width.current;
    const next = width.current = parseFloat(getComputedStyle(node).width);
    if (!from || Math.abs(from - next) < .25 || typeof node.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glide = node.animate([{ width: from + "px" }, { width: next + "px" }], { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" });
    return () => { width.current = parseFloat(getComputedStyle(node).width); glide.cancel(); };
  }, [char]);

  return (
    <span className={css.reel}>
      <span ref={sizer} className={css.sizer}>{char}</span>
      <span className={css.window}>
        <span ref={strip} className={css.strip} style={{ transform: place(turn.to) }}>
          {turn.cells.map((cell, index) => <span key={index} className={css.cell}>{cell}</span>)}
        </span>
      </span>
    </span>
  );
}

/** Text or a number whose characters turn like reels into the new value, landing left to right without overshoot. */
export function SlotText({
  value, format, duration = .9, stagger = .07, spins = 1, align, announce = false, className
}: SlotTextProps) {
  // Decides which markup is drawn, so it has to agree with the server on the first render.
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const number = typeof value === "number";
  const text = number ? (format ? format(value) : value.toLocaleString("en-US")) : value;
  const chars = Array.from(text);

  const [seen, setSeen] = useState({ value, up: true, changed: false });
  if (seen.value !== value) {
    const up = typeof value !== "number" || typeof seen.value !== "number" || value >= seen.value;
    setSeen({ value, up, changed: true });
  }

  // Matching from the end keeps separators on their own reels when a number grows; a leading sign stays where it is.
  const fromEnd = (align ?? (number ? "end" : "start")) === "end";
  const first = fromEnd ? chars.findIndex(char => /[\p{L}\p{N}]/u.test(char)) : 0;
  const lead = first < 0 ? chars.length : first;
  const keyOf = (index: number) => index < lead ? "lead" + index : fromEnd ? "end" + (chars.length - index) : "at" + index;

  return (
    <span className={cx(css.slots, className)}>
      <VisuallyHidden className={css.plain} aria-live={announce ? "polite" : undefined}>{text}</VisuallyHidden>
      <span className={css.row} aria-hidden="true">
        {reduced ? <span className={css.still}>{text}</span> : (
          <AnimatePresence initial={false}>
            {chars.map((char, index) => (
              <motion.span key={keyOf(index)} className={css.slot}
                initial={{ width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }}
                transition={{ width: { duration: .32, ease: [.22, 1, .36, 1] }, opacity: { duration: .16 } }}>
                <Reel char={char} order={index} up={seen.up} spins={spins} entering={seen.changed}
                  time={(duration + index * stagger) * 1000} />
              </motion.span>
            ))}
          </AnimatePresence>
        )}
      </span>
    </span>
  );
}

export default SlotText;
