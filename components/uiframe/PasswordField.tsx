/* UIFrame. MIT licence. */
"use client";

import {
  useId, useLayoutEffect, useRef, useState,
  type ComponentPropsWithRef, type KeyboardEvent, type ReactNode
} from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ViewIcon } from "@hugeicons/core-free-icons";
import { cx, glyph, mergeRefs, useControllable, useReducedMotion } from "./core";
import { Field } from "./Field";
import css from "./PasswordField.module.css";

export type PasswordFieldProps =
  Omit<ComponentPropsWithRef<"input">, "type" | "value" | "defaultValue" | "onChange" | "children"> & {
    label: ReactNode;
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    /** Whether the characters are readable. */
    revealed?: boolean;
    defaultRevealed?: boolean;
    onRevealedChange?: (revealed: boolean) => void;
    hint?: ReactNode;
    error?: ReactNode;
    /** Confirms a good value, such as a repeated password that matches. An error wins over it. */
    success?: ReactNode;
    /** Built-in wording, for translation. */
    messages?: Partial<PasswordFieldMessages>;
  };
export type PasswordFieldMessages = { show: string; hide: string; capsLock: string };

const english: PasswordFieldMessages = { show: "Show password", hide: "Hide password", capsLock: "Caps Lock is on" };
const useSafeLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

export function PasswordField({
  label, value, defaultValue = "", onChange, revealed, defaultRevealed = false, onRevealedChange, hint, error, success, messages,
  id, className, disabled, required, autoComplete = "current-password", ref, onKeyDown, onKeyUp, onBlur,
  "aria-describedby": describedBy, ...rest
}: PasswordFieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const words = { ...english, ...messages };
  const reduced = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<[number | null, number | null] | null>(null);
  const [text, setText] = useControllable(value, defaultValue, onChange);
  const [open, setOpen] = useControllable(revealed, defaultRevealed, onRevealedChange);
  const [caps, setCaps] = useState(false);

  // Browsers move the caret when the input type changes; put it back where the person left it.
  useSafeLayoutEffect(() => {
    const node = input.current, place = caret.current;
    caret.current = null;
    if (node && place && document.activeElement === node) node.setSelectionRange(...place);
  }, [open]);

  // Password managers dispatch bare events without modifier state.
  const watchCaps = (event: KeyboardEvent<HTMLInputElement>) => setCaps(event.getModifierState?.("CapsLock") ?? false);
  const note = caps ? <span className={css.caps}>{words.capsLock}</span> : hint;
  // The Caps Lock warning matters more than a confirmation, so it is not hidden behind one.
  const good = caps ? undefined : success;

  return (
    <div className={cx(css.root, className)}>
      <Field label={label} htmlFor={inputId} hint={note} error={error} success={good} required={required} disabled={disabled}>
        <div className={css.shell} data-invalid={!!error || undefined} data-disabled={disabled || undefined}>
          <input {...rest} ref={mergeRefs(input, ref)} id={inputId} className={css.input} type={open ? "text" : "password"}
            value={text} disabled={disabled} required={required} autoComplete={autoComplete}
            autoCapitalize="none" autoCorrect="off" spellCheck={false}
            aria-invalid={!!error || rest["aria-invalid"] || undefined}
            aria-describedby={cx(describedBy, (error || good || note) ? `${inputId}-message` : null) || undefined}
            onChange={event => setText(event.target.value)}
            onKeyDown={event => { watchCaps(event); onKeyDown?.(event); }}
            onKeyUp={event => { watchCaps(event); onKeyUp?.(event); }}
            onBlur={event => { setCaps(false); onBlur?.(event); }} />
          <button type="button" className={css.toggle} disabled={disabled} aria-controls={inputId} data-on={open || undefined}
            aria-label={open ? words.hide : words.show}
            // Keeps the caret in the field, so revealing mid-typing does not interrupt it.
            onPointerDown={event => { if (document.activeElement === input.current) event.preventDefault(); }}
            onClick={() => {
              caret.current = [input.current?.selectionStart ?? null, input.current?.selectionEnd ?? null];
              setOpen(!open);
            }}>
            <HugeiconsIcon icon={ViewIcon} {...glyph} />
            <svg className={css.slash} viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
              {["cut", "line"].map(kind => (
                <motion.path key={kind} className={css[kind]} d="M2.6 2.6 13.4 13.4" initial={false}
                  animate={{ pathLength: open ? 1 : 0, opacity: open ? 1 : 0 }}
                  transition={reduced ? { duration: 0 } : { pathLength: { duration: .2, ease: [.22, 1, .36, 1] }, opacity: { duration: .06, delay: open ? 0 : .14 } }} />
              ))}
            </svg>
          </button>
        </div>
      </Field>
    </div>
  );
}

export default PasswordField;
