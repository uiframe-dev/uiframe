/* UIFrame. MIT licence. */
"use client";

// The face shared by Toast and ToastStack: icon, copy, one action, dismiss. It holds no position and no timer policy.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon, AlertCircleIcon, Cancel01Icon, CheckmarkCircle02Icon, InformationCircleIcon
} from "@hugeicons/core-free-icons";
import { VisuallyHidden, cx, useReducedMotion } from "./core";
import css from "./ToastCard.module.css";

export type ToastCardTone = "success" | "info" | "warning" | "error" | "loading";
export type ToastCardProps = {
  tone?: ToastCardTone;
  title: ReactNode;
  description?: ReactNode;
  action?: { label: string; onPress: () => void };
  onDismiss?: () => void;
  dismissLabel?: string;
  className?: string;
};

const icons = {
  success: CheckmarkCircle02Icon, info: InformationCircleIcon, warning: Alert02Icon, error: AlertCircleIcon
};
/** Spoken before the title, so the tone never depends on the icon or its colour. */
export const toastCardToneNames: Record<ToastCardTone, string> = {
  success: "Success", info: "Information", warning: "Warning", error: "Error", loading: "In progress"
};

export function ToastCard({
  tone = "success", title, description, action, onDismiss, dismissLabel = "Dismiss notification", className
}: ToastCardProps) {
  const calm = !!useReducedMotion();
  return (
    <div className={cx(css.card, className)} data-tone={tone}>
      <span className={css.icon} aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.span key={tone} className={css.mark}
            initial={{ opacity: 0, scale: calm ? 1 : .7 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: calm ? 1 : .7 }} transition={{ duration: calm ? 0 : .18 }}>
            {tone === "loading"
              ? <span className={css.spinner} />
              : <HugeiconsIcon icon={icons[tone]} size={18} strokeWidth={1.6} />}
          </motion.span>
        </AnimatePresence>
      </span>
      <div className={css.main}>
        <div className={css.copy}>
          <div className={css.title}><VisuallyHidden>{toastCardToneNames[tone]}: </VisuallyHidden>{title}</div>
          {description && <div className={css.description}>{description}</div>}
        </div>
        {action && <button type="button" className={css.action} onClick={action.onPress}>{action.label}</button>}
      </div>
      {onDismiss && (
        <button type="button" className={css.dismiss} aria-label={dismissLabel} onClick={onDismiss}>
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.6} aria-hidden />
        </button>
      )}
    </div>
  );
}

/** Calls `onDone` after `duration` ms of time that was not paused. A hidden tab counts as paused; a changed `token`
 *  starts over. Zero, negative or infinite durations never fire. */
export function useToastTimer(duration: number, paused: boolean, onDone: () => void, token: unknown = 0) {
  const done = useRef(onDone);
  done.current = onDone;
  const left = useRef(duration);
  const [away, setAway] = useState(false);
  useEffect(() => {
    const read = () => setAway(document.visibilityState === "hidden");
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);
  useEffect(() => { left.current = duration; }, [duration, token]);
  useEffect(() => {
    if (paused || away || !(duration > 0) || !Number.isFinite(duration)) return;
    const from = performance.now();
    const timer = window.setTimeout(() => done.current(), left.current);
    return () => {
      window.clearTimeout(timer);
      // Coming back from a pause never leaves less than a second to finish reading.
      left.current = Math.max(1000, left.current - (performance.now() - from));
    };
  }, [duration, paused, away, token]);
}

export default ToastCard;
