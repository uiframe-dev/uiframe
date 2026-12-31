/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, Cancel01Icon, PencilEdit02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, VisuallyHidden, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./InlineEdit.module.css";

export type InlineEditProps = {
  /** The saved value. */
  value: string;
  /** Persists the text. Return a promise to show saving and saved; reject it to go back to the old value with a retry. */
  onSave: (next: string) => void | Promise<unknown>;
  /** Accessible name, such as "Project name". */
  label: string;
  /** Returns a message to refuse the text. */
  validate?: (next: string) => string | null | undefined;
  placeholder?: string;
  /** Wraps and grows. Shift+Enter adds a line. */
  multiline?: boolean;
  variant?: "title" | "body";
  /** Element that holds the text, so a title can stay a heading. */
  as?: "span" | "p" | "h1" | "h2" | "h3";
  /** Shown when saving fails. */
  failure?: string;
  disabled?: boolean;
  className?: string;
};

type Phase = "rest" | "editing" | "saving" | "saved" | "failed";

export function InlineEdit({
  value, onSave, label, validate, placeholder = "Empty", multiline = false, variant = "title", as: Host = "span",
  failure = "Couldn’t save that change.", disabled = false, className
}: InlineEditProps) {
  const id = useId(), messageId = `${id}-message`;
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("rest");
  const [draft, setDraft] = useState(value);
  // What is on its way to the server. Shown at once, a little quieter, until the save lands.
  const [sent, setSent] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [spoken, setSpoken] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const rest = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const run = useRef(0);
  const editing = phase === "editing";
  const shown = sent ?? value;

  useEffect(() => () => { run.current = -1; }, []);
  useEffect(() => {
    if (phase !== "saved") return;
    const timer = window.setTimeout(() => setPhase("rest"), 1600);
    return () => window.clearTimeout(timer);
  }, [phase]);
  useIsoLayoutEffect(() => {
    if (editing) {
      const node = field.current;
      node?.focus();
      if (multiline) node?.setSelectionRange(node.value.length, node.value.length);
      else node?.select();
    } else if (refocus.current) {
      refocus.current = false;
      rest.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  function open() {
    if (disabled || phase === "saving") return;
    // After a failed save the text people wrote is still there to continue with.
    setDraft(phase === "failed" ? draft : value);
    setProblem(null);
    setPhase("editing");
  }
  function cancel(back = true) {
    refocus.current = back;
    setProblem(null);
    setDraft(value);
    setPhase("rest");
  }
  async function send(next: string) {
    const mine = ++run.current;
    setProblem(null);
    let result: void | Promise<unknown>;
    try { result = onSave(next); } catch { fail(); return; }
    if (!(result instanceof Promise)) { setPhase("saved"); setSpoken(`${label} saved`); return; }
    setSent(next);
    setPhase("saving");
    setSpoken("Saving");
    try {
      await result;
      if (run.current !== mine) return;
      setSent(null);
      setPhase("saved");
      setSpoken(`${label} saved`);
    } catch { if (run.current === mine) fail(); }
  }
  function fail() {
    setSent(null);
    setPhase("failed");
    setProblem(failure);
    setSpoken("");
  }
  function save(back: boolean) {
    const next = multiline ? draft.trimEnd() : draft.trim();
    if (next === value) { cancel(back); return; }
    const refusal = validate?.(next);
    if (refusal) { setProblem(refusal); if (back) field.current?.focus(); return; }
    refocus.current = back;
    setDraft(next);
    void send(next);
  }

  function keys(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") { event.preventDefault(); cancel(); }
    else if (event.key === "Enter" && !(multiline && event.shiftKey)) { event.preventDefault(); save(true); }
  }
  function leave(event: FocusEvent) {
    if (!editing || root.current?.contains(event.relatedTarget as Node | null) || !document.hasFocus()) return;
    save(false);
  }

  const control = {
    className: css.control, value: draft, placeholder, "aria-label": label, "aria-invalid": !!problem || undefined,
    "aria-describedby": problem ? messageId : undefined, spellCheck: true, onKeyDown: keys
  };
  const change = (text: string) => { setDraft(text); if (problem) setProblem(validate?.(text.trim()) ?? null); };
  const keepFocus = { onPointerDown: (event: React.PointerEvent) => event.preventDefault() };
  const ease = reduced ? { duration: 0 } : { duration: .18, ease: [.22, 1, .36, 1] as const };

  return (
    <div ref={root} className={cx(css.root, css[variant], className)} data-phase={phase} data-multiline={multiline || undefined}
      data-invalid={(editing && !!problem) || undefined} onBlur={leave}>
      <div className={css.line}>
        <Host className={css.host}>
          <span className={css.box}>
            {editing ? (
              <>
                {/* Sizes the box to the text, so the field is exactly where the words were. */}
                <span className={css.sizer} aria-hidden="true">{(draft || placeholder) + (multiline ? "\u200b" : "")}</span>
                {multiline
                  ? <textarea ref={field as RefObject<HTMLTextAreaElement>} rows={1} {...control} onChange={event => change(event.target.value)} />
                  : <input ref={field as RefObject<HTMLInputElement>} type="text" autoComplete="off" enterKeyHint="done" {...control} onChange={event => change(event.target.value)} />}
              </>
            ) : (
              <button ref={rest} type="button" className={css.display} disabled={disabled} aria-disabled={phase === "saving" || undefined}
                aria-label={`${label}: ${shown || placeholder}${disabled ? "" : ". Edit"}`} title={multiline ? undefined : shown || undefined} onClick={open}>
                <span key={shown} className={css.text} data-empty={!shown || undefined}>{shown || placeholder}</span>
              </button>
            )}
          </span>
        </Host>
        <span className={css.slot}>
          {editing ? (
            <>
              <button type="button" className={css.action} data-main aria-label={`Save ${label.toLowerCase()}`} {...keepFocus} onClick={() => save(true)}>
                <HugeiconsIcon icon={Tick02Icon} {...glyph} />
              </button>
              <button type="button" className={css.action} aria-label="Cancel" {...keepFocus} onClick={() => cancel()}>
                <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
              </button>
            </>
          ) : phase === "saving" ? <span className={css.state}><i className={css.spinner} /></span>
            : phase === "saved" ? (
              <span className={css.state} data-tone="good">
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
                  <motion.path d="m3.2 8.6 3 3 6.4-7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
                    initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={ease} />
                </svg>
              </span>
            ) : !disabled && (
              // The text itself is the control; the pencil only shows that it can be edited.
              <span className={css.state} data-pencil="" aria-hidden="true" onClick={open}>
                <HugeiconsIcon icon={PencilEdit02Icon} {...glyph} />
              </span>
            )}
        </span>
      </div>
      <AnimatePresence initial={false}>
        {problem && (
          <motion.div className={css.reveal} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={ease}>
            <div id={messageId} className={css.message} role="alert">
              <HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={14} />
              <span>{problem}</span>
              {phase === "failed" && <button type="button" className={css.retry} onClick={() => { rest.current?.focus({ preventScroll: true }); void send(draft); }}>Try again</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
    </div>
  );
}

export default InlineEdit;
