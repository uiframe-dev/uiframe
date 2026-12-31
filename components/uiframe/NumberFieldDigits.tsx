/* UIFrame. MIT licence. */
"use client";

import { AnimatePresence, motion } from "motion/react";
import { cx, springs, useReducedMotion } from "./core";
import css from "./NumberFieldDigits.module.css";

export type NumberFieldDigitsProps = {
  /** The number exactly as it should read, e.g. "1,250.00". */
  text: string;
  /** 1 rolls upward (the value grew), -1 downward, 0 swaps without rolling. */
  direction?: -1 | 0 | 1;
  className?: string;
};

const roll = {
  enter: (travel: number) => ({ y: `${travel * 70}%`, opacity: 0 }),
  rest: { y: "0%", opacity: 1 },
  leave: (travel: number) => ({ y: `${travel * -70}%`, opacity: 0 })
};

/** Digits that roll in the direction of change. Decorative: the real value belongs to the input or text beside it. */
export function NumberFieldDigits({ text, direction = 0, className }: NumberFieldDigitsProps) {
  const reduced = useReducedMotion();
  const travel = reduced ? 0 : direction;
  const chars = Array.from(text);
  return (
    <span className={cx(css.row, className)} aria-hidden="true">
      <AnimatePresence initial={false}>
        {chars.map((char, index) => (
          // Columns are counted from the right, so the ones stay the ones when a number gains a digit.
          <motion.span key={chars.length - index} className={css.column}
            initial={{ width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }}
            transition={reduced || !direction ? { duration: 0 } : springs.move}>
            <span className={css.sizer}>{char}</span>
            <AnimatePresence initial={false} custom={travel}>
              <motion.span key={char} className={css.glyph} custom={travel} variants={roll}
                initial="enter" animate="rest" exit="leave"
                transition={direction ? (reduced ? { duration: .12 } : springs.move) : { duration: 0 }}>
                {char}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}

export default NumberFieldDigits;
