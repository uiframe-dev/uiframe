/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { VisuallyHidden, cx, springs, useRoving, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./Stepper.module.css";

export type StepperStep = {
  id: string;
  label: string;
  description?: ReactNode;
  /** What went wrong in this step. Replaces the description and turns the marker into an alert. */
  error?: string;
};
export type StepperProps = {
  steps: readonly StepperStep[];
  /** Index of the step in progress. `steps.length` means everything is done. */
  current: number;
  /** Lets people go back to a finished step. Without it the stepper is read only. */
  onSelect?: (index: number) => void;
  orientation?: "horizontal" | "vertical";
  /** Shows descriptions on every step, or only on the one in progress. Errors always show. */
  details?: "all" | "current";
  /** Markers only, with the current step named underneath. Narrow horizontal steppers do this on their own. */
  compact?: boolean;
  label?: string;
  completeLabel?: string;
  className?: string;
};

type Status = "complete" | "current" | "upcoming" | "error";
const statusText: Record<Status, string> = { complete: "Completed", current: "Current step", upcoming: "Not started", error: "Needs attention" };

export function Stepper({
  steps, current, onSelect, orientation = "horizontal", details = "all", compact = false,
  label = "Progress", completeLabel = "All steps complete", className
}: StepperProps) {
  const calm = !!useReducedMotion();
  const roving = useRoving({ selector: "button", orientation: "both", loop: false });
  const total = steps.length;
  const active = steps[current];
  const position = active ? `Step ${current + 1} of ${total}` : completeLabel;

  // A jump over several steps fills the connectors one after another, in the direction of the jump.
  const before = useRef(current), from = useRef(current);
  if (before.current !== current) { from.current = before.current; before.current = current; }

  const [spoken, setSpoken] = useState("");
  const news = active ? `${position}: ${active.label}${active.error ? `. ${active.error}` : ""}` : completeLabel;
  const told = useRef(news);
  useEffect(() => {
    if (told.current === news) return;
    told.current = news;
    setSpoken(news);
  }, [news]);

  // The caption under compact markers changes length from step to step. Its height glides, so what sits under it never jumps.
  const caption = useRef<HTMLDivElement>(null), tall = useRef<number | null>(null);
  useIsoLayoutEffect(() => {
    const node = caption.current;
    if (!node) return;
    const to = node.offsetHeight, from = tall.current;
    tall.current = to;
    if (from === null || from === to || !from || !to || calm || !node.animate) return;
    node.animate([{ height: from + "px", overflow: "clip" }, { height: to + "px", overflow: "clip" }], { duration: 240, easing: "cubic-bezier(.22, 1, .36, 1)" });
  });

  const list = (
    <ol className={css.list} style={{ "--count": total } as CSSProperties} onKeyDown={onSelect ? roving : undefined}>
      {steps.map((step, index) => {
        const status: Status = step.error ? "error" : index < current ? "complete" : index === current ? "current" : "upcoming";
        const reachable = !!onSelect && index <= current;
        const Head = reachable ? "button" : "span";
        const filled = index < current;
        const order = current > from.current ? index - from.current : from.current - 1 - index;
        const note = step.error ?? (details === "all" || index === current ? step.description : undefined);
        return (
          <li key={step.id} className={css.step} data-status={status}>
            <Head className={css.head} {...(reachable ? { type: "button" as const, onClick: () => { if (index !== current) onSelect(index); } } : null)}
              data-link={(reachable && index !== current) || undefined} aria-current={index === current ? "step" : undefined}>
              <span className={css.marker} aria-hidden="true">
                <AnimatePresence initial={false}>
                  <motion.span key={status === "error" ? "error" : status === "complete" ? "done" : "number"} className={css.glyph}
                    initial={{ opacity: 0, scale: calm ? 1 : .6 }} animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: calm ? 1 : .6 }} transition={calm ? { duration: 0 } : springs.snap}>
                    {status === "error" ? <HugeiconsIcon icon={Alert02Icon} size={15} strokeWidth={1.8} />
                      : status === "complete" ? <HugeiconsIcon icon={Tick02Icon} size={17} strokeWidth={2} />
                      : index + 1}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span className={css.text}>
                <span className={css.label}>{step.label}</span>
                <VisuallyHidden>. {statusText[status]}. </VisuallyHidden>
                <AnimatePresence initial={false}>
                  {note && (
                    <motion.span key={step.error ? "error" : "note"} className={css.fold}
                      initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: calm ? 0 : .24, ease: [.22, 1, .36, 1] }}>
                      <span className={step.error ? css.error : css.note}>{note}</span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </Head>
            {index < total - 1 && (
              <span className={css.rail} aria-hidden="true">
                <span className={css.fill} data-filled={filled || undefined}
                  style={{ transitionDelay: calm ? undefined : `${Math.max(0, Math.min(order, 5)) * 90}ms` }} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
  const rest = (
    <>
      <div ref={caption} className={css.caption} aria-hidden="true">
        <span className={css.position}>{active ? position : null}</span>
        <span className={css.label}>{active ? active.label : completeLabel}</span>
        {(active?.error || active?.description) && (
          <span className={active.error ? css.error : css.note}>{active.error ?? active.description}</span>
        )}
      </div>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
    </>
  );
  const classes = cx(css.root, css[orientation], compact && css.compact, className);
  return onSelect
    ? <nav className={classes} aria-label={label}>{list}{rest}</nav>
    : <div className={classes} role="group" aria-label={label}>{list}{rest}</div>;
}

export default Stepper;
