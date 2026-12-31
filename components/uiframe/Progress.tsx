/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { VisuallyHidden, cx, glyph, springs, useReducedMotion } from "./core";
import css from "./Progress.module.css";

export type ProgressProps = {
  /** How much is done, out of `max`. Null when the amount is not known yet: the bar then only shows that work goes on. */
  value: number | null;
  max?: number;
  /** What is progressing. Shown above the bar and used as its name. */
  label?: string;
  /** Keeps the label for assistive technology only. */
  hideLabel?: boolean;
  /** Shows the percentage, and a check at the end. */
  showValue?: boolean;
  /** One quiet line under the bar, such as "240 of 412 rows". */
  hint?: ReactNode;
  /** The work stopped. Say why in `hint`. */
  failed?: boolean;
  className?: string;
};

export function Progress({
  value, max = 100, label = "Progress", hideLabel = false, showValue = false, hint, failed = false, className
}: ProgressProps) {
  const calm = !!useReducedMotion();
  const id = useId();
  const unknown = value === null;
  const percent = unknown || !(max > 0) ? 0 : Math.min(100, Math.max(0, value / max * 100));
  const complete = !unknown && percent === 100 && !failed;

  // One spring moves the bar and the number, so they always agree.
  const run = useSpring(percent, { stiffness: springs.settle.stiffness, damping: springs.settle.damping, restDelta: .05 });
  const x = useTransform(run, now => `${now - 100}%`);
  // Rounding down keeps "100%" for the end.
  const [count, setCount] = useState(Math.floor(percent));
  useMotionValueEvent(run, "change", now => setCount(Math.min(Math.floor(percent), Math.max(0, Math.floor(now + .05)))));
  useEffect(() => { if (calm) { run.jump(percent); setCount(Math.floor(percent)); } else run.set(percent); }, [percent, calm, run]);
  const showRow = !hideLabel || showValue;

  return (
    <div className={cx(css.root, className)} data-complete={complete || undefined} data-failed={failed || undefined}>
      {showRow && (
        <div className={css.row}>
          {hideLabel ? <span /> : <span className={css.label} id={id}>{label}</span>}
          {showValue && !unknown && (
            <span className={css.value} aria-hidden="true">
              <AnimatePresence initial={false}>
                {complete && (
                  <motion.span className={css.check} initial={{ opacity: 0, scale: calm ? 1 : .7 }}
                    animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={calm ? { duration: 0 } : springs.snap}>
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} {...glyph} size={15} />
                  </motion.span>
                )}
              </AnimatePresence>
              {complete ? 100 : count}%
            </span>
          )}
        </div>
      )}
      <div className={css.track} role="progressbar"
        aria-labelledby={hideLabel ? undefined : id} aria-label={hideLabel ? label : undefined}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={unknown ? undefined : Math.floor(percent)}
        aria-valuetext={unknown ? "In progress" : `${Math.floor(percent)}%${failed ? ", stopped" : ""}`}
        aria-describedby={hint ? id + "hint" : undefined}>
        {unknown ? <span className={css.sweep} /> : <motion.span className={css.fill} style={{ x }} />}
      </div>
      {hint && <div className={css.hint} id={id + "hint"}>
        {failed && <><HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={14} /><VisuallyHidden>Stopped: </VisuallyHidden></>}
        <span>{hint}</span>
      </div>}
    </div>
  );
}

export default Progress;
