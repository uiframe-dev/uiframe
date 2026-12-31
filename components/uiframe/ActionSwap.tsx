/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { ActionSwapFace, ActionSwapSpinner, ActionSwapStatus } from "./ActionSwapFace";
import { cx, glyph, useControllable } from "./core";
import css from "./ActionSwap.module.css";

export type ActionSwapState = {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "quiet";
  /** Shown while the action runs on the way into this state. Without it the button folds into a spinner. */
  pendingLabel?: string;
  /** Milliseconds before this state moves on by itself, for short confirmations. */
  holdFor?: number;
};

export type ActionSwapProps = {
  /** In order. Each press moves to the next and wraps around. */
  states: readonly ActionSwapState[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Runs on press. Return a promise to show a working phase; a rejection keeps the current state. */
  onAction?: (next: ActionSwapState, current: ActionSwapState) => void | PromiseLike<unknown>;
  failureLabel?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

const shortest = 450;

/** One button that steps through a few related states in place, such as Follow and Following. */
export function ActionSwap({
  states, value, defaultValue, onChange, onAction, failureLabel = "Try again", size = "md", disabled, className, ref
}: ActionSwapProps) {
  const [id, setId] = useControllable(value, defaultValue ?? states[0]?.id ?? "", onChange);
  const [phase, setPhase] = useState<"rest" | "working" | "failed">("rest");
  const alive = useRef(true);
  const failure = useRef(0);
  const index = Math.max(0, states.findIndex(state => state.id === id));
  const current = states[index], next = states[(index + 1) % states.length];

  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(failure.current); }; }, []);
  useEffect(() => {
    if (!current?.holdFor || phase !== "rest") return;
    const timer = setTimeout(() => setId(next.id), current.holdFor);
    return () => clearTimeout(timer);
  }, [current?.id, current?.holdFor, phase, next?.id, setId]);

  if (!current) return null;

  async function press() {
    if (phase === "working") return;
    clearTimeout(failure.current);
    try {
      const work = onAction?.(next, current);
      if (work && typeof work.then === "function") {
        setPhase("working");
        // A working phase that flashes by reads as a glitch, so it always lasts long enough to see.
        await Promise.all([work, new Promise(done => setTimeout(done, shortest))]);
      }
      if (!alive.current) return;
      setPhase("rest");
      setId(next.id);
    } catch {
      if (!alive.current) return;
      setPhase("failed");
      failure.current = window.setTimeout(() => setPhase("rest"), 1800);
    }
  }

  const working = phase === "working", failed = phase === "failed";
  const folded = working && !next.pendingLabel;
  const label = failed ? failureLabel : working ? next.pendingLabel ?? "" : current.label;
  const tone = failed ? "danger" : current.tone ?? "neutral";
  return (
    <>
      <Button
        ref={ref} size={size} disabled={disabled || states.length < 2} onClick={press}
        variant={tone === "accent" ? "primary" : "secondary"}
        className={cx(css.button, className)} data-tone={tone} data-folded={folded || undefined}
        aria-busy={working || undefined} aria-disabled={working || undefined}
        aria-label={folded ? current.label : undefined}
      >
        <ActionSwapFace
          label={label} phase={phase + ":" + (working ? next.id : failed ? "" : current.id)}
          icon={working ? <ActionSwapSpinner /> : failed ? <HugeiconsIcon icon={AlertCircleIcon} {...glyph} /> : current.icon && <span className={css.icon}>{current.icon}</span>}
        />
      </Button>
      <ActionSwapStatus message={folded ? "Working" : label} />
    </>
  );
}

export default ActionSwap;
