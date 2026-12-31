/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, useControllable, useIsoLayoutEffect } from "./core";
import css from "./RadioGroup.module.css";

export type RadioGroupOption = { value: string; label: ReactNode; description?: ReactNode; disabled?: boolean };

export type RadioGroupProps = {
  options: readonly (string | RadioGroupOption)[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Name of the group, shown above it. */
  label: ReactNode;
  /** Keeps the name for assistive tech only. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** Side by side while there is room, instead of stacked. */
  inline?: boolean;
  /** No edge or fill on the rows, for use inside a surface that already has them. */
  flush?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
};

type RadioGroupGlide = { x: number; y: number; width: number; height: number; off: boolean; still: boolean };

/** Measures the chosen row so one highlight can glide to it. A resize moves the highlight without the glide. */
function useRadioGroupGlide(chosen: string, shape: string) {
  const host = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<RadioGroupGlide | null>(null);
  const place = useRef((still: boolean) => {
    const item = host.current?.querySelector<HTMLInputElement>("input:checked")?.closest("label");
    setBox(before => {
      if (!item) return null;
      const next = {
        x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight,
        off: item.hasAttribute("data-disabled"), still: still || !before
      };
      return before && (Object.keys(next) as (keyof RadioGroupGlide)[]).every(key => before[key] === next[key]) ? before : next;
    });
  });
  useIsoLayoutEffect(() => place.current(false), [chosen]);
  useIsoLayoutEffect(() => {
    const node = host.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    place.current(true);
    const watch = new ResizeObserver(() => place.current(true));
    watch.observe(node);
    node.querySelectorAll("label").forEach(item => watch.observe(item));
    return () => watch.disconnect();
  }, [shape]);
  return [host, box] as const;
}

export function RadioGroup({
  options, value, defaultValue = "", onChange, label, hideLabel = false, hint, error, inline = false, flush = false,
  disabled = false, required = false, name, id, className
}: RadioGroupProps) {
  const own = useId();
  const field = id ?? own;
  const [chosen, setChosen] = useControllable(value, defaultValue, onChange);
  const message = error || hint;
  const [rows, glide] = useRadioGroupGlide(chosen, `${inline} ${flush} ${disabled} ${options.map(entry => typeof entry === "string" ? entry : `${entry.value}${entry.disabled ? "!" : ""}`).join("|")}`);

  // Arrow keys are the browser's own. Home and End are not, so they are added here.
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Home" && event.key !== "End") return;
    const open = Array.from(event.currentTarget.querySelectorAll<HTMLInputElement>("input:not(:disabled)"));
    const target = open[event.key === "Home" ? 0 : open.length - 1];
    if (!target) return;
    event.preventDefault();
    target.focus();
    if (target.value !== chosen) setChosen(target.value);
  }

  return (
    <fieldset id={field} role="radiogroup" className={cx(css.group, className)} disabled={disabled}
      aria-labelledby={`${field}-label`} aria-describedby={message ? `${field}-message` : undefined}
      aria-invalid={!!error || undefined} aria-required={required || undefined}>
      <legend id={`${field}-label`} className={cx(css.legend, hideLabel && css.hidden)}>{label}</legend>
      <div ref={rows} className={cx(css.options, inline && css.inline, flush && css.flush)} data-glide={glide && !flush ? "" : undefined} onKeyDown={keys}>
        {/* One highlight for the whole group. Until it is measured the chosen row draws its own. */}
        {glide && !flush && (
          <span className={css.glide} aria-hidden="true" data-still={glide.still || undefined} data-off={glide.off || undefined}
            style={{ translate: `${glide.x}px ${glide.y}px`, width: glide.width, height: glide.height }} />
        )}
        {options.map((entry, index) => {
          const option = typeof entry === "string" ? { value: entry, label: entry } as RadioGroupOption : entry;
          const at = `${field}-${index}`;
          return (
            <label key={option.value} className={css.option} data-disabled={disabled || option.disabled || undefined}>
              {/* Radios need a shared name for arrow keys. Without a `name` prop they stay out of any form. */}
              <input type="radio" className={css.input} name={name ?? field} form={name ? undefined : `${field}-none`}
                value={option.value} checked={option.value === chosen} disabled={option.disabled} required={required && !!name}
                aria-labelledby={`${at}-label`} aria-describedby={option.description ? `${at}-description` : undefined}
                onChange={() => setChosen(option.value)} />
              <span className={css.mark} aria-hidden="true" />
              <span className={css.copy}>
                <span id={`${at}-label`} className={css.label}>{option.label}</span>
                {option.description && <span id={`${at}-description`} className={css.description}>{option.description}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {message && (
        <p id={`${field}-message`} className={css.message} data-invalid={!!error || undefined}>
          {error && <HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={14} />}<span>{message}</span>
        </p>
      )}
    </fieldset>
  );
}

export default RadioGroup;
