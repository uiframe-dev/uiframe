/* UIFrame. MIT licence. */
"use client";

import { Fragment, useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircleIcon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, springs, useControllable, useReducedMotion } from "./core";
import css from "./OtpInput.module.css";

export type OtpInputProps = {
  label: string;
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called once each time the last cell is filled. Verify the code on your server here. */
  onComplete?: (value: string) => void;
  description?: ReactNode;
  error?: string;
  /** Shown once the server has accepted the code. */
  success?: string;
  /** Digits only with a numeric keyboard, or letters and digits. */
  mode?: "numeric" | "text";
  /** Splits the cells into groups of this many, such as 3 for "123 456". */
  groupSize?: number;
  /** Keeps the code legible but blocks edits while it is checked. */
  busy?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Next to the message, such as a "Send a new code" button. */
  actions?: ReactNode;
  /** Adds a hidden field with the whole code to a surrounding form. */
  name?: string;
  className?: string;
};

export function OtpInput({
  label, length = 6, value, defaultValue = "", onChange, onComplete, description, error, success,
  mode = "numeric", groupSize = 0, busy = false, disabled = false, autoFocus = false, actions, name, className
}: OtpInputProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const row = useRef<HTMLDivElement>(null);
  const [stored, store] = useControllable(value, defaultValue, onChange);
  const [focused, setFocused] = useState<number | null>(null);
  const [wave, setWave] = useState(0);

  const clean = (text: string) =>
    (mode === "numeric" ? text.replace(/\D/g, "") : text.replace(/[^a-z0-9]/gi, "").toUpperCase());
  const code = clean(stored).slice(0, length);
  // The code has no holes: the caret can never sit past the first empty cell.
  const reach = Math.min(code.length, length - 1);
  // Focus moves right after a digit lands, before the next render, so the focus guard reads this instead.
  const edge = useRef(reach);
  edge.current = reach;
  const locked = busy || disabled;
  const invalid = !!error;

  const cell = (index: number) => row.current?.querySelectorAll("input")[index];
  // Where a code that cannot fit one phone row breaks: at the group edge nearest the middle, or in the middle.
  const size = groupSize > 0 && groupSize < length ? groupSize : 0;
  const fold = size ? Math.ceil(length / 2 / size) * size : Math.ceil(length / 2);
  const split = (index: number) => groupSize > 0 && index > 0 && index < length && index % groupSize === 0;
  const focus = (index: number) => cell(Math.max(0, Math.min(index, length - 1)))?.focus();

  function commit(next: string, caret: number) {
    const trimmed = next.slice(0, length);
    if (trimmed !== code) {
      store(trimmed);
      if (trimmed.length === length) onComplete?.(trimmed);
    }
    edge.current = Math.min(trimmed.length, length - 1);
    focus(Math.min(caret, trimmed.length));
  }
  function insert(index: number, text: string) {
    const typed = clean(text);
    if (!typed || locked) return;
    // A full code replaces everything, wherever the caret is.
    const at = typed.length >= length ? 0 : index;
    setWave(typed.length > 1 ? at : -1);
    commit(code.slice(0, at) + typed + code.slice(at + typed.length), at + typed.length);
  }

  function change(index: number, raw: string) {
    const held = code[index] ?? "";
    // Some phone keyboards never name the Backspace key; all that arrives is the emptied cell.
    if (!raw && held) {
      if (!locked) commit(code.slice(0, index) + code.slice(index + 1), index === code.length - 1 ? index : index - 1);
      return;
    }
    const typed = clean(raw);
    // Without a selection the browser appends to the held character; keep only what is new.
    insert(index, held && typed.length === 2 ? typed.replace(held, "") : typed);
  }
  function keys(event: KeyboardEvent<HTMLInputElement>, index: number) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const remove = (at: number, caret: number) => {
      if (!locked && at >= 0 && at < code.length) commit(code.slice(0, at) + code.slice(at + 1), caret);
    };
    switch (event.key) {
      case "ArrowLeft": focus(index - 1); break;
      case "ArrowRight": focus(Math.min(index + 1, reach)); break;
      case "Home": focus(0); break;
      case "End": focus(reach); break;
      case "Backspace":
        // Clearing the last digit leaves the caret in its cell, ready to retype it.
        if (index < code.length) remove(index, index === code.length - 1 ? index : index - 1);
        else remove(index - 1, index - 1);
        break;
      case "Delete": remove(index, index); break;
      default:
        // Handled here so typing the same digit over itself still moves on. Phones without key names use onChange.
        if (event.key.length !== 1 || event.nativeEvent.isComposing) return;
        insert(index, event.key);
    }
    event.preventDefault();
  }
  function paste(event: ClipboardEvent<HTMLInputElement>, index: number) {
    event.preventDefault();
    insert(index, event.clipboardData.getData("text"));
  }

  // A code that is there from the start is simply shown; only typed characters rise in.
  const live = useRef(false);
  useEffect(() => { live.current = true; }, []);

  useEffect(() => { if (autoFocus) cell(0)?.focus({ preventScroll: true }); }, []);

  // A new error nudges the row once. Focus stays in the cell it was in.
  useEffect(() => {
    if (!error || reduced) return;
    row.current?.animate?.(
      [0, -5, 4, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 280, easing: "ease-out" }
    );
  }, [error, reduced]);

  const message = error ?? success ?? description;
  const tone = error ? "error" : success ? "success" : "hint";

  return (
    <div className={cx(css.root, className)} data-state={error ? "error" : success ? "success" : undefined}>
      <span id={id + "-label"} className={css.label}>{label}</span>
      <div ref={row} role="group" aria-labelledby={id + "-label"} aria-describedby={message ? id + "-message" : undefined}
        aria-busy={busy || undefined} data-long={length > 6 ? "rows" : length > 4 ? "row" : undefined} className={css.cells} data-disabled={disabled || undefined}
        onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null); }}>
        {Array.from({ length }, (_, index) => {
          const char = code[index] ?? "";
          const turn = length > 4 && index === fold;
          return (
            <Fragment key={index}>
            {turn && <span className={css.turn} aria-hidden="true" />}
            <span className={css.cell} data-filled={!!char || undefined}
              data-split={split(index) || undefined} data-first={index === 0 || split(index) || undefined} data-turn={turn || undefined}
              data-last={index === length - 1 || split(index + 1) || undefined} data-edge={index === 0 ? "start" : index === length - 1 ? "end" : length > 4 && index + 1 === fold ? "fold" : undefined}>
              <input id={`${id}-${index}`} type="text" value={char} disabled={disabled} readOnly={busy}
                inputMode={mode === "numeric" ? "numeric" : "text"} pattern={mode === "numeric" ? "[0-9]*" : undefined}
                autoComplete={index === 0 ? "one-time-code" : "off"} autoCapitalize="characters" autoCorrect="off"
                spellCheck={false} enterKeyHint="done" tabIndex={index === reach ? 0 : -1}
                aria-label={`${label}, ${mode === "numeric" ? "digit" : "character"} ${index + 1} of ${length}`}
                aria-invalid={invalid || undefined}
                onChange={event => change(index, event.target.value)}
                onKeyDown={event => keys(event, index)}
                onPaste={event => paste(event, index)}
                onFocus={event => {
                  if (index > edge.current) { focus(edge.current); return; }
                  setFocused(index);
                  event.currentTarget.select();
                }}
                onPointerUp={event => event.currentTarget.select()} />
              {char && (
                <motion.span key={char} className={css.char} aria-hidden="true"
                  initial={live.current && { opacity: 0, y: reduced ? 0 : 8 }} animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reduced ? 0 : .18, ease: [.16, 1, .3, 1],
                    delay: reduced || wave < 0 ? 0 : Math.max(0, index - wave) * .03
                  }}>{char}</motion.span>
              )}
              {focused === index && !char && !locked && <span className={css.caret} aria-hidden="true" />}
              {focused === index && (
                <motion.span className={css.ring} layoutId={id + "ring"} layoutDependency={focused} aria-hidden="true"
                  transition={reduced ? { duration: 0 } : springs.snap} />
              )}
            </span>
            </Fragment>
          );
        })}
      </div>
      {name && <input type="hidden" name={name} value={code} />}
      {(message || actions) && (
        <div className={css.foot}>
          <div id={id + "-message"} className={css.message} data-tone={tone} role={error ? "alert" : "status"}>
            <AnimatePresence initial={false} mode="popLayout">
              {message && (
                <motion.span key={tone + (error ?? success ?? "")} className={css.copy}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : .18 }}>
                  {tone !== "hint" && (
                    <HugeiconsIcon icon={error ? AlertCircleIcon : CheckmarkCircle02Icon} size={14} strokeWidth={1.6} aria-hidden />
                  )}
                  <span>{message}</span>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          {actions && <div className={css.actions}>{actions}</div>}
        </div>
      )}
    </div>
  );
}

export default OtpInput;
