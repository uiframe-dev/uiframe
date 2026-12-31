/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type CSSProperties, type ReactNode } from "react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, useControllable, useIsoLayoutEffect } from "./core";
import css from "./RadioCards.module.css";

export type RadioCardsOption = {
  value: string;
  label: ReactNode;
  /** One or two short lines under the label. */
  description?: ReactNode;
  /** A price, estimate or other figure: at the end of a list row, at the foot of a grid card. */
  meta?: ReactNode;
  /** Decorative glyph beside the label. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Says why a disabled card cannot be chosen, in place of the description. */
  reason?: ReactNode;
};

export type RadioCardsProps = {
  options: readonly RadioCardsOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Name of the group, shown above it. */
  label: ReactNode;
  /** Keeps the name for assistive tech only. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  layout?: "grid" | "list";
  /** Narrowest a grid column may get, in px, before the grid drops one. Default 180. */
  minColumn?: number;
  disabled?: boolean;
  required?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
};

type RadioCardsRing = { x: number; y: number; width: number; height: number; off: boolean; still: boolean };

/** Measures the chosen card so one ring can glide to it. A resize moves the ring without the glide. */
function useRadioCardsRing(chosen: string, shape: string) {
  const host = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<RadioCardsRing | null>(null);
  const place = useRef((still: boolean) => {
    const item = host.current?.querySelector<HTMLInputElement>("input:checked")?.closest("label");
    setBox(before => {
      if (!item) return null;
      const next = {
        x: item.offsetLeft, y: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight,
        off: item.hasAttribute("data-disabled"), still: still || !before
      };
      return before && (Object.keys(next) as (keyof RadioCardsRing)[]).every(key => before[key] === next[key]) ? before : next;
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

export function RadioCards({
  options, value, defaultValue = "", onChange, label, hideLabel = false, hint, error, layout = "grid", minColumn = 180,
  disabled = false, required = false, name, id, className
}: RadioCardsProps) {
  const own = useId();
  const field = id ?? own;
  const [chosen, setChosen] = useControllable(value, defaultValue, onChange);
  const message = error || hint;
  const [cards, ring] = useRadioCardsRing(chosen, `${layout} ${minColumn} ${disabled} ${options.map(option => `${option.value}${option.disabled ? "!" : ""}`).join("|")}`);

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
    <fieldset id={field} role="radiogroup" className={cx(css.root, className)} disabled={disabled}
      aria-labelledby={`${field}-label`} aria-describedby={message ? `${field}-message` : undefined}
      aria-invalid={!!error || undefined} aria-required={required || undefined}>
      <legend id={`${field}-label`} className={cx(css.legend, hideLabel && css.hidden)}>{label}</legend>
      <div ref={cards} className={cx(css.cards, css[layout])} data-ring={ring ? "" : undefined} onKeyDown={keys}
        style={{ "--column": `${minColumn}px` } as CSSProperties}>
        {/* One ring for the whole group. Until it is measured the chosen card draws its own. */}
        {ring && (
          <span className={css.ring} aria-hidden="true" data-still={ring.still || undefined} data-off={ring.off || undefined}
            style={{ translate: `${ring.x}px ${ring.y}px`, width: ring.width, height: ring.height }} />
        )}
        {options.map((option, index) => {
          const at = `${field}-${index}`;
          const off = disabled || option.disabled;
          const detail = off && option.reason ? option.reason : option.description;
          return (
            <label key={option.value} className={css.card} data-disabled={off || undefined}>
              {/* Radios need a shared name for arrow keys. Without a `name` prop they stay out of any form. */}
              <input type="radio" className={css.input} name={name ?? field} form={name ? undefined : `${field}-none`}
                value={option.value} checked={option.value === chosen} disabled={option.disabled} required={required && !!name}
                aria-labelledby={`${at}-label`}
                aria-describedby={cx(!!detail && `${at}-detail`, !!option.meta && `${at}-meta`) || undefined}
                onChange={() => setChosen(option.value)} />
              <span className={css.mark} aria-hidden="true" />
              <span className={css.body}>
                <span className={css.title}>
                  {option.icon && <span className={css.icon} aria-hidden="true">{option.icon}</span>}
                  <span id={`${at}-label`} className={css.label}>{option.label}</span>
                </span>
                {detail && <span id={`${at}-detail`} className={css.detail}>{detail}</span>}
              </span>
              {option.meta && <span id={`${at}-meta`} className={css.meta}>{option.meta}</span>}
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

export default RadioCards;
