/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { Button, type ButtonProps } from "./Button";
import { ActionSwapSpinner, ActionSwapStatus, ActionSwapFace, ActionSwapTick } from "./ActionSwapFace";
import { cx, glyph } from "./core";
import css from "./ActionButton.module.css";

export type ActionButtonProps = Omit<ButtonProps, "children" | "onClick" | "loading" | "iconOnly"> & {
  label: string;
  /** Runs on press. The working state lasts until the promise settles. */
  onAction: () => void | Promise<unknown>;
  pendingLabel?: string;
  successLabel?: string;
  /** Shown for a moment when the action fails. */
  failureLabel?: string;
  /** Milliseconds before a success returns to rest. 0 keeps it. */
  resetAfter?: number;
  onError?: (error: unknown) => void;
  /** Mark after the label at rest. Pass null for none. */
  trailing?: ReactNode;
};

type Phase = "rest" | "working" | "done" | "failed";

/** A button for one asynchronous commit. It shows the work and the result where the press happened. */
export function ActionButton({
  label, onAction, pendingLabel = "Saving", successLabel = "Saved", failureLabel = "Try again", resetAfter = 2400,
  onError, trailing = <HugeiconsIcon icon={ArrowRight02Icon} {...glyph} />, className, ...rest
}: ActionButtonProps) {
  const [phase, setPhase] = useState<Phase>("rest");
  const alive = useRef(true);
  const timer = useRef(0);
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearTimeout(timer.current); }; }, []);

  async function press() {
    if (phase === "working" || phase === "done") return;
    clearTimeout(timer.current);
    setPhase("working");
    try {
      await onAction();
      if (!alive.current) return;
      setPhase("done");
      if (resetAfter > 0) timer.current = window.setTimeout(() => setPhase("rest"), resetAfter);
    } catch (error) {
      onError?.(error);
      if (!alive.current) return;
      setPhase("failed");
      timer.current = window.setTimeout(() => setPhase("rest"), 4000);
    }
  }

  const text = { rest: label, working: pendingLabel, done: successLabel, failed: failureLabel }[phase];
  const mark = { rest: trailing, working: <ActionSwapSpinner />, done: <ActionSwapTick />, failed: <HugeiconsIcon icon={AlertCircleIcon} {...glyph} /> }[phase];
  const busy = phase === "working" || phase === "done";
  return (
    <>
      <Button
        {...rest} onClick={press} className={cx(css.button, className)}
        aria-busy={phase === "working" || undefined} aria-disabled={busy || rest["aria-disabled"] || undefined}
      >
        <ActionSwapFace
          phase={phase + text}
          label={<>{text}{mark && <span className={css.mark} data-phase={phase} aria-hidden="true">{mark}</span>}</>}
        />
      </Button>
      <ActionSwapStatus message={phase === "failed" ? `${label} did not finish. ${failureLabel}.` : phase === "rest" ? "" : text} />
    </>
  );
}

export default ActionButton;
