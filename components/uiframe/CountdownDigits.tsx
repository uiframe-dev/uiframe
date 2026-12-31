/* UIFrame. MIT licence. */
"use client";

// A run of text whose digits roll like a counter when they change. It is drawn for the eye only: give the value to
// assistive technology separately, next to it.
import { useEffect, useRef } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { cx, springs, useReducedMotion } from "./core";
import css from "./CountdownDigits.module.css";

export type CountdownDigitsProps = {
  /** Formatted text, such as "1,284.50" or "07". Only the digits move. */
  value: string;
  /** Which way the digits roll. "auto" compares the numbers: up when it grew, down when it shrank. */
  direction?: "auto" | "up" | "down";
  /** Digits on the tens wheel, for values that carry early: 6 for minutes and seconds, 3 for hours. */
  tens?: number;
  className?: string;
};

const amount = (text: string) => Number(text.replace(/[^\d.-]/g, ""));
const fold = (value: number, size: number) => ((value % size) + size) % size;

/** One place. Its position is a running count, and the two faces show the digits on either side of it, so a change of
 *  several steps passes through every digit between and an interrupted roll carries on from where it is. */
function Wheel({ digit, way, size }: { digit: number; way: number; size: number }) {
  const turn = useMotionValue(digit);
  const goal = useRef(digit);
  useEffect(() => {
    const steps = fold((digit - goal.current) * way, size);
    if (!steps) return;
    goal.current += steps * way;
    const roll = animate(turn, goal.current, { type: "spring", stiffness: 210, damping: 29, restDelta: .002 });
    return () => roll.stop();
  }, [digit]); // eslint-disable-line react-hooks/exhaustive-deps
  const near = useTransform(turn, now => fold(Math.floor(now + 1e-6), size));
  const next = useTransform(turn, now => fold(Math.floor(now + 1e-6) + 1, size));
  const part = useTransform(turn, now => Math.max(0, now - Math.floor(now + 1e-6)));
  const above = useTransform(part, now => `${now * -100}%`), below = useTransform(part, now => `${100 - now * 100}%`);
  const shown = useTransform(part, now => now > .001 ? 1 : 0);
  return (
    <span className={css.wheel}>
      <motion.span className={css.digit} style={{ y: above }}>{near}</motion.span>
      <motion.span className={css.digit} style={{ y: below, opacity: shown }}>{next}</motion.span>
    </span>
  );
}

const place = { initial: { width: 0, opacity: 0 }, animate: { width: "auto", opacity: 1 }, exit: { width: 0, opacity: 0 } };

export function CountdownDigits({ value, direction = "auto", tens, className }: CountdownDigitsProps) {
  const calm = !!useReducedMotion();
  const last = useRef({ text: value, way: 1 });
  if (last.current.text !== value) {
    const grew = amount(value) >= amount(last.current.text);
    last.current = { text: value, way: grew ? 1 : -1 };
  }
  const way = direction === "auto" ? last.current.way : direction === "up" ? 1 : -1;
  if (calm) return <span className={cx(css.run, className)} aria-hidden="true">{value}</span>;

  // Places are counted from the decimal point, so "9.9" to "10.0" keeps its units and tenths in the same wheels.
  const chars = Array.from(value);
  const point = value.lastIndexOf(".") < 0 ? chars.length : value.lastIndexOf(".");
  return (
    <span className={cx(css.run, className)} aria-hidden="true">
      <AnimatePresence initial={false}>
        {chars.map((char, index) => {
          const at = point - index, digit = /\d/.test(char);
          return (
            <motion.span key={(digit ? "d" : "s") + at} className={css.place} {...place} transition={{ ...springs.move, opacity: { duration: .16 } }}>
              {digit ? <Wheel digit={Number(char)} way={way} size={tens && at === 2 && Number(char) < tens ? tens : 10} /> : char}
            </motion.span>
          );
        })}
      </AnimatePresence>
    </span>
  );
}

export default CountdownDigits;
