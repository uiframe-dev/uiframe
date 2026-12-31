/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useTransform, type MotionValue } from "motion/react";
import { cx, useMediaQuery, VisuallyHidden } from "./core";
import css from "./AnimatedCounter.module.css";

export type AnimatedCounterProps = {
  value: number;
  /** Small text above the number. */
  label?: ReactNode;
  /** Text right before the number, such as "$". */
  prefix?: string;
  /** Text right after the number, such as "%". */
  suffix?: string;
  /** Fixed number of fraction digits. */
  decimals?: number;
  /** Number formatting. Fixed by default, so the server and the browser print the same text. */
  locale?: string;
  size?: "sm" | "md" | "lg";
  /** Rolls up from zero the first time the number scrolls into view. */
  rollOnView?: boolean;
  /** Reads each new value aloud. Leave it off for values that change often. */
  announce?: boolean;
  className?: string;
};

type Part = { key: string; text: string; digit: number | null; place: number };

/** Digits are keyed by their place from the decimal point, so the ones column stays the ones column when the number grows. */
function split(text: string, decimals: number): Part[] {
  let place = -decimals;
  return Array.from(text).reverse().map((char): Part => {
    const digit = char >= "0" && char <= "9" ? Number(char) : null;
    return digit === null ? { key: `mark${place}${char}`, text: char, digit, place } : { key: `digit${place}`, text: char, digit, place: place++ };
  }).reverse();
}

export function AnimatedCounter({
  value, label, prefix = "", suffix = "", decimals = 0, locale = "en-US", size = "md", rollOnView = false, announce = false, className
}: AnimatedCounterProps) {
  // Read after mounting, so the first client render matches the server's.
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const root = useRef<HTMLSpanElement>(null);
  const seen = useInView(root, { once: true, amount: .6 });
  const waiting = rollOnView && !calm && !seen;
  const text = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, numberingSystem: "latn" }).format(value);

  // Every column turns the way the whole number moved: up for more, down for less.
  const before = useRef(value);
  const direction = useRef(1);
  if (value !== before.current) {
    direction.current = value > before.current ? 1 : -1;
    before.current = value;
  }

  return (
    <span className={cx(css.root, css[size], className)}>
      {label != null && <span className={css.label}>{label}</span>}
      <span ref={root} className={css.value}>
        <VisuallyHidden role={announce ? "status" : undefined}>{prefix}{text}{suffix}</VisuallyHidden>
        <span className={css.wheels} aria-hidden="true">
          {prefix && <span className={css.affix}>{prefix}</span>}
          <AnimatePresence initial={false}>
            {split(text, decimals).map(part => (
              <motion.span
                key={part.key}
                className={css.part}
                initial={calm ? false : { width: 0, opacity: 0 }}
                animate={{ width: "auto", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: calm ? 0 : .32, ease: [.22, 1, .36, 1] }}
              >
                {part.digit === null ? part.text
                  : <Wheel digit={waiting ? 0 : part.digit} direction={direction.current} calm={calm} delay={rollOnView ? Math.max(0, part.place) * .04 : 0} />}
              </motion.span>
            ))}
          </AnimatePresence>
          {suffix && <span className={css.affix}>{suffix}</span>}
        </span>
      </span>
    </span>
  );
}

/** One digit column. Its position counts whole turns, so 9 rolls on to 0 instead of running back. */
function Wheel({ digit, direction, calm, delay }: { digit: number; direction: number; calm: boolean; delay: number }) {
  const turn = useMotionValue(digit);
  const goal = useRef(digit);
  useEffect(() => {
    const from = ((goal.current % 10) + 10) % 10;
    const travel = (((digit - from) * direction) % 10 + 10) % 10;
    goal.current += travel * direction;
    if (turn.get() === goal.current) return;
    if (calm) { turn.set(goal.current); return; }
    const roll = animate(turn, goal.current, { type: "spring", visualDuration: .6, bounce: 0, delay });
    return () => roll.stop();
    // A change of direction alone moves nothing; only a new digit does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digit, calm]);
  return (
    <span className={css.wheel}>
      <span className={css.sizer}>0</span>
      {Array.from({ length: 10 }, (_, face) => <Face key={face} face={face} turn={turn} />)}
    </span>
  );
}

function Face({ face, turn }: { face: number; turn: MotionValue<number> }) {
  // Distance from the window, wrapped to -5..5, so each face comes round from the nearer side.
  const y = useTransform(turn, now => `${((((face - now) % 10) + 15) % 10 - 5) * 100}%`);
  const visibility = useTransform(turn, now => Math.abs((((face - now) % 10) + 15) % 10 - 5) < 1 ? "visible" : "hidden");
  return <motion.span className={css.face} style={{ y, visibility }}>{face}</motion.span>;
}

export default AnimatedCounter;
