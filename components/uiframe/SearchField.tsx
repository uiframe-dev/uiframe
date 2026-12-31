/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useMemo, useRef, type ComponentPropsWithRef, type KeyboardEvent as ReactKeyboardEvent
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, mergeRefs, useReducedMotion } from "./core";
import css from "./SearchField.module.css";

/** Native input props (`name`, `ref`, `disabled`, `maxLength`…) go to the input; `className` goes to the root. */
export type SearchFieldProps = Omit<ComponentPropsWithRef<"input">, "value" | "defaultValue" | "onChange" | "type"> & {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name. Hidden unless `showLabel` is set. */
  label: string;
  showLabel?: boolean;
  placeholder?: string;
  busy?: boolean;
  /** A single key, e.g. "/", that focuses the field from anywhere on the page. */
  shortcut?: string;
  className?: string;
};

function isTyping(event: KeyboardEvent) {
  const target = event.composedPath()[0];
  return target instanceof HTMLElement
    && (target.isContentEditable || target.matches("input,textarea,select"));
}

export function SearchField({
  value, onChange, label, showLabel = false, placeholder, busy = false, shortcut, className, id, ref, onKeyDown, ...rest
}: SearchFieldProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const input = useRef<HTMLInputElement>(null);
  const refs = useMemo(() => mergeRefs(input, ref), [ref]);
  const reduced = useReducedMotion();
  const locked = !!(rest.disabled || rest.readOnly);

  useEffect(() => {
    if (!shortcut) return;
    function jump(event: KeyboardEvent) {
      const field = input.current;
      if (!field || field.disabled || event.defaultPrevented || event.repeat || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event)) return;
      if (event.key.toLowerCase() !== shortcut!.toLowerCase()) return;
      // Never pull focus out of an open dialog or into a part of the page that is switched off.
      const modal = document.querySelector("dialog:modal,[aria-modal='true']");
      if (field.closest("[inert]") || (modal && !modal.contains(field))) return;
      event.preventDefault();
      field.focus();
      field.select();
    }
    document.addEventListener("keydown", jump);
    return () => document.removeEventListener("keydown", jump);
  }, [shortcut]);

  function keys(event: ReactKeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || locked) return;
    if (event.key !== "Escape" || !value || event.nativeEvent.isComposing) return;
    // The first Escape belongs to the text; a surrounding panel gets the next one.
    event.preventDefault();
    event.stopPropagation();
    onChange("");
  }

  const small = { opacity: 0, scale: reduced ? 1 : .7 };
  const name = <label className={showLabel ? css.title : css.label} htmlFor={inputId}>{label}</label>;
  const shell = (
    <div className={cx(css.field, !showLabel && className)}>
      {!showLabel && name}
      <input autoComplete="off" spellCheck={false} enterKeyHint="search" {...rest}
        ref={refs} id={inputId} className={css.input} type="search" value={value} placeholder={placeholder}
        aria-busy={busy || undefined} aria-keyshortcuts={shortcut}
        onChange={event => onChange(event.target.value)} onKeyDown={keys} />
      <span className={css.lead} aria-hidden="true">
        {busy
          ? <i className={css.spinner} />
          : <HugeiconsIcon icon={Search01Icon} {...glyph} />}
      </span>
      <AnimatePresence initial={false}>
        {value && !locked && (
          <motion.button key="clear" type="button" className={css.clear} aria-label="Clear search"
            initial={small} animate={{ opacity: 1, scale: 1 }} exit={{ ...small, pointerEvents: "none" }}
            transition={{ duration: reduced ? 0 : .14, ease: [.22, 1, .36, 1] }}
            onClick={() => { onChange(""); input.current?.focus(); }}>
            <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />
          </motion.button>
        )}
      </AnimatePresence>
      {!value && shortcut && !rest.disabled && <kbd className={css.hint} aria-hidden="true">{shortcut}</kbd>}
    </div>
  );
  return showLabel ? <div className={cx(css.stack, className)}>{name}{shell}</div> : shell;
}

export default SearchField;
