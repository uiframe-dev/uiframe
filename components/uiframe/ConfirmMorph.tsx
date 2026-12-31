/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { ActionSwapSpinner, ActionSwapStatus, ActionSwapTick, useActionSwapGlide } from "./ActionSwapFace";
import { Button } from "./Button";
import { HoldToConfirm } from "./HoldToConfirm";
import { cx, glyph, mergeRefs, useControllable, useDismiss } from "./core";
import css from "./ConfirmMorph.module.css";

export type ConfirmMorphState = "idle" | "confirming" | "counting" | "pending" | "done" | "error";

export type ConfirmMorphProps = {
  label: string;
  icon?: ReactNode;
  /** The question, such as "Delete 3 files?". Defaults to the label with a question mark. */
  prompt?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  doneLabel?: string;
  errorLabel?: string;
  retryLabel?: string;
  undoLabel?: string;
  undoingLabel?: string;
  /** Colours the confirm answer. The resting button stays neutral. */
  tone?: "danger" | "neutral";
  /** press answers at once, hold asks for a held press, countdown leaves some seconds to cancel. */
  mode?: "press" | "hold" | "countdown";
  holdDuration?: number;
  /** Seconds counted down in countdown mode. */
  countdown?: number;
  /** Return a promise to show the working state. A rejection shows the error with Retry. */
  onConfirm: () => void | Promise<unknown>;
  /** Adds Undo to the result. */
  onUndo?: () => void | Promise<unknown>;
  onCancel?: () => void;
  state?: ConfirmMorphState;
  defaultState?: ConfirmMorphState;
  onStateChange?: (state: ConfirmMorphState) => void;
  /** Milliseconds before an unanswered question returns to rest. 0 waits for ever. */
  confirmTimeout?: number;
  /** Milliseconds a result stays. 0 keeps it. */
  resultTimeout?: number;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
};

/** Runs `done` after `ms`, counting only the time that is not paused. */
function useTimeout(ms: number, active: boolean, paused: boolean, done: () => void) {
  const left = useRef(ms);
  const latest = useRef(done);
  latest.current = done;
  useEffect(() => { left.current = ms; }, [ms, active]);
  useEffect(() => {
    if (!active || paused || ms <= 0) return;
    const start = performance.now();
    const timer = setTimeout(() => latest.current(), left.current);
    return () => { clearTimeout(timer); left.current -= performance.now() - start; };
  }, [ms, active, paused]);
}

/** Asks, works and reports in the place of the button that was pressed, instead of opening a dialog. */
export function ConfirmMorph({
  label, icon, prompt = `${label}?`, confirmLabel = "Delete", cancelLabel = "Cancel", pendingLabel = "Deleting", doneLabel = "Deleted",
  errorLabel = "Couldn’t finish", retryLabel = "Retry", undoLabel = "Undo", undoingLabel = "Restoring", tone = "danger", mode = "press",
  holdDuration = 1000, countdown = 3, onConfirm, onUndo, onCancel, state: given, defaultState = "idle", onStateChange,
  confirmTimeout = 6000, resultTimeout = 5000, disabled, className, ref
}: ConfirmMorphProps) {
  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [state, setState] = useControllable(given, defaultState, onStateChange);
  const [seconds, setSeconds] = useState(countdown);
  const [resting, setResting] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [note, setNote] = useState("");
  const alive = useRef(true);
  const opened = useRef(0);
  const owned = useRef(false);
  const moved = useRef(state);
  const paused = resting || hidden;

  useActionSwapGlide(surface, content, state + (state === "pending" && undoing));
  useEffect(() => {
    alive.current = true;
    const update = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => { alive.current = false; document.removeEventListener("visibilitychange", update); };
  }, []);

  // Focus follows the button through its states, but only while the person is still working with it.
  useEffect(() => {
    if (moved.current === state) return;
    moved.current = state;
    if (state === "confirming") { opened.current = performance.now(); }
    if (!owned.current) return;
    const face = content.current;
    (face?.querySelector<HTMLElement>("[data-lead], button[data-tone]") ?? face?.querySelector<HTMLElement>("button:not(:disabled)") ?? root.current)?.focus({ preventScroll: true });
  }, [state]);

  async function perform(back: boolean) {
    setUndoing(back);
    setState("pending");
    try {
      await (back ? onUndo?.() : onConfirm());
      if (alive.current) setState(back ? "idle" : "done");
    } catch {
      if (alive.current) setState("error");
    }
  }
  function confirm() {
    // The second half of a double click lands on Confirm. That is not an answer.
    if (performance.now() - opened.current < 280) return;
    if (mode === "countdown") { setSeconds(countdown); setState("counting"); }
    else void perform(false);
  }
  function cancel() { setState("idle"); onCancel?.(); }

  const asking = state === "confirming" || state === "counting";
  // Only an open question is a layer. A result that lingers must not take Escape from something else on the page.
  useDismiss(asking, reason => {
    if (reason === "escape") cancel();
    else { owned.current = false; if (state === "confirming") cancel(); }
  }, [root]);
  useTimeout(confirmTimeout, state === "confirming", paused, cancel);
  useTimeout(resultTimeout, state === "done", paused, () => setState("idle"));

  // The countdown keeps running under the pointer: the person asked for it.
  useEffect(() => {
    if (state !== "counting" || hidden) return;
    const timer = setTimeout(() => seconds > 1 ? setSeconds(seconds - 1) : void perform(false), 1000);
    return () => clearTimeout(timer);
  }, [state, seconds, hidden]);

  const guard = (event: KeyboardEvent) => { if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault(); };
  const spoken = {
    idle: "", confirming: prompt, counting: `${pendingLabel} in ${countdown} seconds. Press Escape to cancel.`,
    pending: undoing ? undoingLabel : pendingLabel, done: onUndo ? `${doneLabel}. ${undoLabel} is available.` : doneLabel, error: errorLabel
  }[state];

  const faces: Record<ConfirmMorphState, () => ReactNode> = {
    idle: () => (
      <Button variant="ghost" className={css.rest} disabled={disabled} onClick={() => { owned.current = true; setNote(""); setState("confirming"); }}>
        {icon && <span className={css.icon} aria-hidden="true">{icon}</span>}{label}
      </Button>
    ),
    confirming: () => (
      <>
        <span className={css.prompt} title={prompt}>{prompt}</span>
        <Button variant="ghost" size="sm" className={css.answer} onClick={cancel}>{cancelLabel}</Button>
        {mode === "hold" ? (
          <span className={css.hold}>
            <HoldToConfirm
              size="sm" icon={null} tone={tone} label={confirmLabel} confirmedLabel={confirmLabel} duration={holdDuration} className={css.answer}
              onConfirm={() => void perform(false)} onHoldChange={holding => { setResting(holding); setNote(holding ? "" : "Press and hold"); }}
            />
          </span>
        ) : (
          <Button data-lead="" size="sm" variant="ghost" className={cx(css.answer, css.confirm)} onKeyDown={guard} onClick={confirm}>{confirmLabel}</Button>
        )}
      </>
    ),
    counting: () => (
      <>
        <span className={css.status}>
          <svg className={css.ring} viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx={8} cy={8} r={6.6} /><circle cx={8} cy={8} r={6.6} pathLength={1} style={{ animationDuration: countdown + "s", animationPlayState: hidden ? "paused" : undefined }} />
          </svg>
          <span>{pendingLabel} in <span key={seconds} className={css.seconds}>{seconds}</span></span>
        </span>
        <Button data-lead="" variant="ghost" size="sm" className={cx(css.answer, css.back)} onKeyDown={guard} onClick={cancel}>{cancelLabel}</Button>
      </>
    ),
    pending: () => <span className={cx(css.status, css.quiet)}><ActionSwapSpinner />{undoing ? undoingLabel : pendingLabel}</span>,
    done: () => (
      <>
        <span className={css.status}><span className={css.good}><ActionSwapTick /></span>{doneLabel}</span>
        {onUndo && <Button variant="ghost" size="sm" className={cx(css.answer, css.back)} onKeyDown={guard} onClick={() => void perform(true)}>{undoLabel}</Button>}
      </>
    ),
    error: () => (
      <>
        <span className={css.status}><span className={css.bad}><HugeiconsIcon icon={AlertCircleIcon} {...glyph} /></span>{errorLabel}</span>
        <Button variant="ghost" size="sm" className={css.answer} onClick={() => setState("idle")}>{cancelLabel}</Button>
        <Button data-lead="" variant="ghost" size="sm" className={cx(css.answer, css.back)} onKeyDown={guard} onClick={() => void perform(undoing)}>{retryLabel}</Button>
      </>
    )
  };

  return (
    <div
      ref={mergeRefs(root, ref)} className={cx(css.root, className)} data-state={state} data-tone={tone} tabIndex={-1}
      role={state === "idle" ? undefined : "group"} aria-label={state === "idle" ? undefined : asking ? prompt : label}
      aria-busy={state === "pending" || undefined}
      onPointerEnter={event => { if (event.pointerType !== "touch") setResting(true); }} onPointerLeave={() => setResting(false)}
      onKeyDown={event => {
        if (event.key !== "Escape" || state === "idle" || state === "pending") return;
        event.preventDefault();
        if (asking) cancel(); else setState("idle");
      }}
      onFocus={() => { owned.current = true; }}
      onBlur={event => { if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) owned.current = false; }}
    >
      <div ref={surface} className={css.surface} data-disabled={(disabled && state === "idle") || undefined}>
        <AnimatePresence initial={false}>
          <Face key={state} content={content} render={faces[state]} />
        </AnimatePresence>
      </div>
      {/* The hold hint belongs to the open question. Once the work starts, the state speaks. */}
        <ActionSwapStatus message={state === "confirming" && note ? note : spoken} />
    </div>
  );
}

/** One state at its natural width. A leaving state steps out of the flow and fades while the surface moves to the next. */
function Face({ render, content }: { render: () => ReactNode; content: RefObject<HTMLDivElement | null> }) {
  const present = useIsPresent();
  return (
    <motion.div
      ref={present ? content : undefined} className={css.face} inert={!present}
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .18, delay: .05 } }} exit={{ opacity: 0, transition: { duration: .08 } }}
    >
      {render()}
    </motion.div>
  );
}

export default ConfirmMorph;
