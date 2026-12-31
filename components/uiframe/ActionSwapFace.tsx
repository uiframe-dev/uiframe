/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { VisuallyHidden, cx, useIsoLayoutEffect } from "./core";
import css from "./ActionSwapFace.module.css";

export type ActionSwapFaceProps = {
  /** What is shown now. A change crossfades to it as one word. */
  label: ReactNode;
  icon?: ReactNode;
  /** Identifies the current content when the label is not a string. */
  phase?: string;
  /** Other labels this spot can show. The widest sets the width, so a change never moves the neighbours. */
  reserve?: readonly string[];
  align?: "start" | "center";
  className?: string;
};

/** Glides `frame` from its old width to its new one when `phase` changes. `content` is measured at its natural width. */
export function useActionSwapGlide(frame: RefObject<HTMLElement | null>, content: RefObject<HTMLElement | null>, phase: string) {
  const before = useRef<number | null>(null);
  useIsoLayoutEffect(() => {
    const box = frame.current, inner = content.current;
    if (!box || !inner) return;
    const from = before.current, to = inner.offsetWidth;
    before.current = to;
    if (from === null || Math.abs(from - to) < 1 || !box.animate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glide = box.animate([{ width: from + "px" }, { width: to + "px" }], { duration: 260, easing: "cubic-bezier(.22, 1, .36, 1)" });
    return () => glide.cancel();
  }, [phase]);
}

/** The label and icon inside a button that changes state: old content fades out in place while the new fades in. */
export function ActionSwapFace({ label, icon, phase, reserve, align = "center", className }: ActionSwapFaceProps) {
  const frame = useRef<HTMLSpanElement>(null);
  const content = useRef<HTMLSpanElement>(null);
  const key = phase ?? String(label);
  useActionSwapGlide(frame, content, reserve ? "" : key);
  return (
    <span ref={frame} className={cx(css.frame, className)} data-align={align}>
      {reserve?.map(text => (
        <span key={text} className={css.sizer} aria-hidden="true">{icon && <span className={css.icon} />}{text}</span>
      ))}
      <AnimatePresence initial={false}>
        <Phase key={key} content={content} icon={icon} label={label} />
      </AnimatePresence>
    </span>
  );
}

function Phase({ label, icon, content }: { label: ReactNode; icon?: ReactNode; content: RefObject<HTMLSpanElement | null> }) {
  const present = useIsPresent();
  return (
    <motion.span
      ref={present ? content : undefined}
      className={cx(css.phase, !present && css.leaving)}
      aria-hidden={!present || undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: .18, delay: .04 } }}
      exit={{ opacity: 0, transition: { duration: .09 } }}
    >
      {icon && <span className={css.icon} aria-hidden="true">{icon}</span>}
      {label}
    </motion.span>
  );
}

/** A tick that draws itself in. */
export function ActionSwapTick({ size = 16 }: { size?: number }) {
  return (
    <svg className={css.draw} width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.2 8.6 6.4 11.8 12.8 4.6" pathLength={1} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ActionSwapSpinner() {
  return <span className={css.spinner} aria-hidden="true" />;
}

/** Announces `message` politely when it changes. Nothing is read on first render. */
export function ActionSwapStatus({ message }: { message: string }) {
  const first = useRef(message);
  const [changed, setChanged] = useState(false);
  useEffect(() => { if (message !== first.current) setChanged(true); }, [message]);
  return <VisuallyHidden role="status">{changed ? message : ""}</VisuallyHidden>;
}

export default ActionSwapFace;
