/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type ClipboardEvent, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { VisuallyHidden, cx, glyph, mergeRefs, springs, useControllable, useReducedMotion } from "./core";
import { Field } from "./Field";
import { useSteadyClicks } from "./steadyClicks";
import css from "./TagInput.module.css";

export type TagInputProps = {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (value: string[]) => void;
  /** Draws the label, hint and error around the control. Leave it out to place the control in your own `Field`. */
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  /** Return a message to refuse a tag, or undefined to accept it. */
  validate?: (tag: string) => string | undefined;
  /** The most tags the field takes. */
  max?: number;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits one entry per tag with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "data-autofocus"?: string | boolean;
};

const none: readonly string[] = [];
const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

export function TagInput({
  value, defaultValue = none, onChange, label, hint, error, placeholder = "Add a tag", validate, max = Infinity,
  disabled = false, required = false, invalid, name, id, className, ref,
  "aria-label": ariaLabel, "aria-describedby": describedBy, "data-autofocus": autofocus
}: TagInputProps) {
  const own = useId();
  const field = id ?? own;
  const input = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();
  const [tags, setTags] = useControllable<readonly string[]>(value, defaultValue, next => onChange?.([...next]));
  const [draft, setDraft] = useState("");
  // The tag Backspace or the arrow keys stand on. The next Backspace removes it.
  const [picked, setPicked] = useState<string | null>(null);
  const [clash, setClash] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string>();
  const [news, setNews] = useState("");
  const current = picked !== null && tags.includes(picked) ? picked : null;
  const problem = error || refusal;

  // The shell follows its wrapped rows instead of jumping when a tag starts or leaves a line.
  const rows = useRef<HTMLDivElement>(null);
  // A removed tag lets the next one up under the pointer.
  useSteadyClicks(rows);
  const [box, setBox] = useState<{ height: number | "auto"; known: boolean }>({ height: "auto", known: false });
  useEffect(() => {
    const node = rows.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setBox(last => ({ height: node.offsetHeight, known: last.height !== "auto" })));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  /** Adds what it can and returns what it could not, so nothing typed is lost. */
  function add(text: string): string {
    const next = [...tags];
    const left: string[] = [];
    let reason: string | undefined, repeated: string | null = null;
    for (const part of text.split(/[,\n\t]/).map(item => item.trim()).filter(Boolean)) {
      const twin = next.find(tag => same(tag, part));
      if (twin) { repeated = twin; reason ??= `${twin} is already added`; left.push(part); continue; }
      const message = next.length >= max ? `You can add up to ${max}` : validate?.(part);
      if (message) { reason ??= message; left.push(part); continue; }
      next.push(part);
    }
    const added = next.slice(tags.length);
    if (added.length) setTags(next);
    setPicked(null);
    setClash(repeated);
    setRefusal(reason);
    setNews([added.length ? `Added ${added.join(", ")}.` : "", reason ? `${reason}.` : ""].join(" ").trim());
    return left.join(", ");
  }
  function remove(tag: string) {
    setTags(tags.filter(item => item !== tag));
    setPicked(null);
    setClash(null);
    setRefusal(undefined);
    setNews(`Removed ${tag}.`);
    input.current?.focus();
  }
  function pick(tag: string | null) {
    setPicked(tag);
    setNews(tag === null ? "" : `${tag}. Press Backspace to remove it.`);
  }

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    const { key, currentTarget: node } = event;
    const start = node.selectionStart === 0 && node.selectionEnd === 0;
    const at = current === null ? tags.length : tags.indexOf(current);
    // Enter with nothing typed still submits the form around the field.
    if (key === "Enter" ? !!draft.trim() : key === ",") setDraft(add(draft));
    else if ((key === "Backspace" || key === "Delete") && current !== null) remove(current);
    else if ((key === "Backspace" || key === "ArrowLeft") && (start || current !== null) && at > 0) pick(tags[at - 1]);
    else if (key === "ArrowRight" && current !== null) pick(tags[at + 1] ?? null);
    else if (key === "Escape" && current !== null) pick(null);
    else return;
    event.preventDefault();
  }
  function paste(event: ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text");
    if (!/[,\n\t]/.test(text)) return;
    event.preventDefault();
    setDraft(add(draft + text));
  }

  const control = (
    <span className={cx(css.root, !label && className)}>
      <motion.span className={css.shell} initial={false} animate={{ height: box.height }}
        transition={reduced || !box.known ? { duration: 0 } : springs.settle}
        data-invalid={invalid || !!problem || undefined} data-disabled={disabled || undefined}>
        <div ref={rows} className={css.rows}
          onMouseDown={event => {
            if (event.target === input.current || (event.target as Element).closest("button")) return;
            event.preventDefault();
            const tag = (event.target as Element).closest<HTMLElement>("[data-tag]")?.dataset.tag;
            if (disabled) return;
            if (tag !== undefined) pick(tag === current ? null : tag);
            input.current?.focus();
          }}>
          <AnimatePresence initial={false} mode="popLayout">
            {tags.map(tag => (
              <motion.span key={tag} layout={reduced ? false : "position"} layoutDependency={tags} className={css.tag} data-tag={tag}
                data-picked={tag === current || undefined} data-clash={tag === clash || undefined}
                initial={{ opacity: 0, scale: reduced ? 1 : .92 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduced ? 1 : .92, transition: { duration: reduced ? 0 : .1 } }}
                transition={reduced ? { duration: 0 } : { ...springs.move, opacity: { duration: .14 } }}>
                <span className={css.text}>{tag}</span>
                <button type="button" className={css.remove} disabled={disabled} aria-label={`Remove ${tag}`} onClick={() => remove(tag)}>
                  <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={12} />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
          <input ref={mergeRefs(input, ref)} id={field} type="text" className={css.input} value={draft} disabled={disabled}
            autoComplete="off" enterKeyHint="done" placeholder={tags.length ? undefined : placeholder}
            aria-label={ariaLabel} aria-required={required || undefined} aria-invalid={invalid || !!problem || undefined}
            aria-describedby={cx(describedBy, !!label && !!(problem || hint) && `${field}-message`) || undefined}
            data-autofocus={autofocus}
            onChange={event => {
              setDraft(event.target.value);
              setPicked(null);
              setClash(null);
              setRefusal(undefined);
            }}
            onKeyDown={keys} onPaste={paste}
            // Leaving the field keeps what was typed as a tag, so saving a form never drops it.
            onBlur={() => { setPicked(null); if (draft.trim()) setDraft(add(draft)); }} />
        </div>
      </motion.span>
      {name && !disabled && tags.map(tag => <input key={tag} type="hidden" name={name} value={tag} />)}
      <VisuallyHidden role="status">{news}</VisuallyHidden>
    </span>
  );

  if (!label) return control;
  return (
    <div className={cx(css.field, className)}>
      <Field label={label} htmlFor={field} hint={hint} error={problem} required={required}>{control}</Field>
    </div>
  );
}

export default TagInput;
