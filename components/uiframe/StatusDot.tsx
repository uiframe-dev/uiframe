/* UIFrame. MIT licence. */
"use client";

import { useLayoutEffect, useRef, type HTMLAttributes } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, VisuallyHidden, useReducedMotion } from "./core";
import css from "./StatusDot.module.css";

export type StatusDotStatus = "online" | "busy" | "away" | "degraded" | "offline";
export type StatusDotTone = "neutral" | "blue" | "green" | "amber" | "red";
export type StatusDotShape = "dot" | "bar" | "moon" | "diamond" | "ring";

export type StatusDotProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** A preset, or any other word together with `label`, `tone` and `shape`. */
  status: StatusDotStatus | (string & {});
  label?: string;
  /** Shows the mark alone. The label is still read by assistive tech. */
  labelHidden?: boolean;
  tone?: StatusDotTone;
  shape?: StatusDotShape;
  /** A slow halo for something that is live right now. On by default for "online" only. */
  pulse?: boolean;
  size?: "sm" | "md" | "lg";
  /** Reads changes out politely. Use it on the one status that matters, not on every row. */
  announce?: boolean;
};

const presets: Record<StatusDotStatus, { label: string; tone: StatusDotTone; shape: StatusDotShape }> = {
  online: { label: "Online", tone: "green", shape: "dot" },
  busy: { label: "Busy", tone: "red", shape: "bar" },
  away: { label: "Away", tone: "amber", shape: "moon" },
  degraded: { label: "Degraded", tone: "amber", shape: "diamond" },
  offline: { label: "Offline", tone: "neutral", shape: "ring" }
};

export function StatusDot({
  status, label, labelHidden = false, tone, shape, pulse, size = "md", announce = false, className, ...rest
}: StatusDotProps) {
  const preset = Object.hasOwn(presets, status) ? presets[status as StatusDotStatus] : undefined;
  const text = label ?? preset?.label ?? status.charAt(0).toUpperCase() + status.slice(1);
  const calm = !!useReducedMotion();
  const slot = useRef<HTMLSpanElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const width = useRef<number | null>(null);

  // The slot glides from the old label's width to the new one, so whatever follows it slides instead of jumping.
  useLayoutEffect(() => {
    const from = width.current, next = word.current?.offsetWidth ?? null;
    width.current = next;
    if (from === null || next === null || from === next) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glide = slot.current?.animate?.(
      [{ width: from + "px" }, { width: next + "px" }], { duration: 280, easing: "cubic-bezier(.22, 1, .36, 1)" }
    );
    return () => glide?.cancel();
  }, [text, size, labelHidden]);

  return (
    <span
      {...rest}
      role={announce ? "status" : rest.role}
      className={cx(css.root, css[size], css[tone ?? preset?.tone ?? "neutral"], className)}
    >
      <span className={css.mark} data-live={(pulse ?? status === "online") || undefined} aria-hidden="true">
        <span className={css.shape} data-shape={shape ?? preset?.shape ?? "dot"} />
      </span>
      {labelHidden ? <VisuallyHidden>{text}</VisuallyHidden> : (
        <span ref={slot} className={css.slot}>
          <AnimatePresence initial={false} mode="popLayout">
            <Word key={text} text={text} calm={calm} measure={word} />
          </AnimatePresence>
        </span>
      )}
    </span>
  );
}

function Word({ text, calm, measure, ref }: {
  text: string; calm: boolean; measure: React.RefObject<HTMLSpanElement | null>; ref?: React.Ref<HTMLSpanElement>;
}) {
  return (
    <motion.span
      ref={ref}
      className={css.word}
      initial={{ opacity: 0, y: calm ? 0 : 5 }}
      animate={{ opacity: 1, y: 0, transition: { duration: calm ? 0 : .22, ease: [.16, 1, .3, 1] } }}
      exit={{ opacity: 0, y: calm ? 0 : -5, transition: { duration: calm ? 0 : .12 } }}
    >
      <span ref={measure}>{text}</span>
    </motion.span>
  );
}

export default StatusDot;
