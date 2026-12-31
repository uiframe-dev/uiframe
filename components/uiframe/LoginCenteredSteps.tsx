/* UIFrame. MIT licence. */
"use client";

import { useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { cx, springs, useReducedMotion } from "./core";
import css from "./LoginCenteredSteps.module.css";

export type LoginCenteredStepsProps = {
  /** Names the visible step. Changing it slides to the new children. */
  step: string;
  /** 1 moves forward, -1 back. */
  direction?: 1 | -1;
  children: ReactNode;
  className?: string;
};

type Travel = { direction: number; reduced: boolean };
const travel = {
  enter: ({ direction, reduced }: Travel) => ({ opacity: 0, x: reduced ? 0 : direction * 20 }),
  rest: { opacity: 1, x: 0 },
  exit: ({ direction, reduced }: Travel) => ({
    opacity: 0, x: reduced ? 0 : direction * -14, transition: { duration: reduced ? 0 : .12 }
  })
};

function Step({ custom, children, ref }: { custom: Travel; children: ReactNode; ref?: Ref<HTMLDivElement> }) {
  // The step on its way out stays visible for a moment but can no longer be reached.
  const present = useIsPresent();
  return (
    <motion.div ref={ref} className={css.step} inert={!present} custom={custom} variants={travel}
      initial="enter" animate="rest" exit="exit" transition={{ ...springs.move, opacity: { duration: .18 } }}>
      {children}
    </motion.div>
  );
}

/** The card shared by the sign in and sign up blocks: one step at a time, with the height following the content. */
export function LoginCenteredSteps({ step, direction = 1, children, className }: LoginCenteredStepsProps) {
  const reduced = !!useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const custom = { direction, reduced };

  useLayoutEffect(() => {
    const node = track.current;
    if (!node) return;
    const watch = new ResizeObserver(() => setHeight(node.offsetHeight));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  return (
    <div className={cx(css.card, className)}>
      <motion.div className={css.frame} initial={false} animate={{ height }}
        transition={reduced ? { duration: 0 } : springs.move}>
        <div ref={track} className={css.track}>
          <AnimatePresence mode="popLayout" initial={false} custom={custom}>
            <Step key={step} custom={custom}>{children}</Step>
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

/** A tick that draws itself once. Shown only after the host confirmed the result. */
export function LoginCenteredTick() {
  const reduced = useReducedMotion();
  const from = reduced ? false : { pathLength: 0, opacity: 0 };
  return (
    <svg className={css.tick} viewBox="0 0 44 44" aria-hidden="true">
      <motion.circle cx="22" cy="22" r="20.5" initial={from} animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: .4, ease: [.22, 1, .36, 1] }} />
      <motion.path d="M14.5 22.5l5 5 10-11" initial={from} animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: .26, delay: .2, ease: [.22, 1, .36, 1] }} />
    </svg>
  );
}

/** What was confirmed, as short label and value rows under the last heading. */
export function LoginCenteredFacts({ items }: { items: readonly (readonly [label: string, value: ReactNode])[] }) {
  return (
    <dl className={css.facts}>
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

export default LoginCenteredSteps;
