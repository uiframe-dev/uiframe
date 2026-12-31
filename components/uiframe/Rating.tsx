/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { StarIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { VisuallyHidden, cx, useControllable } from "./core";
import css from "./Rating.module.css";

export type RatingProps = {
  /** Name of the rating, shown above the stars. */
  label: string;
  /** Keeps the name for assistive tech only. */
  hideLabel?: boolean;
  /** 0 means not rated. A read-only rating also draws fractions such as 4.3. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  max?: number;
  /** Lets people choose half stars. */
  half?: boolean;
  /** Pressing the chosen star again clears the rating. Default true. */
  clearable?: boolean;
  size?: "sm" | "md" | "lg";
  readOnly?: boolean;
  disabled?: boolean;
  /** Words for 1, 2, 3 … shown beside the stars. Without them it reads "4 of 5". */
  words?: readonly string[];
  /** Hides the text beside the stars. */
  hideValue?: boolean;
  hint?: ReactNode;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
};

const tidy = (value: number) => String(Math.round(value * 10) / 10);

export function Rating({
  label, hideLabel = false, value, defaultValue = 0, onChange, max = 5, half = false, clearable = true, size = "md",
  readOnly = false, disabled = false, words, hideValue = false, hint, name, id, className
}: RatingProps) {
  const own = useId();
  const field = id ?? own;
  const stars = useRef<HTMLDivElement>(null);
  const press = useRef<{ from: number; moved: boolean } | null>(null);
  // After a press the preview rests until the pointer reaches another star; otherwise a cleared rating still looks full.
  const resting = useRef<number | null>(null);
  const slid = useRef(false);
  const [cleared, setCleared] = useState(false);
  const [rated, setRated] = useControllable(value, defaultValue, onChange);
  const [preview, setPreview] = useState<number | null>(null);
  const step = half ? .5 : 1;
  const live = !readOnly && !disabled;
  const shown = preview ?? rated;
  const steps = Array.from({ length: Math.round(max / step) }, (_, index) => (index + 1) * step);

  const read = (at: number) => at <= 0 ? "Not rated" : words?.[at - 1] ?? `${tidy(at)} of ${max}`;
  const speak = (at: number) => [Number.isInteger(at) && words?.[at - 1], `${tidy(at)} of ${max} stars`].filter(Boolean).join(", ");

  function commit(at: number) {
    resting.current = preview;
    setPreview(null);
    setCleared(at === 0 && rated > 0);
    if (at === rated) return;
    setRated(at);
    // The stars that now count answer in a short wave, first to last.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    Array.from(stars.current?.querySelectorAll<HTMLElement>("[data-star] > :not(input)") ?? []).forEach((part, index) => {
      const place = Math.floor(index / 2);
      if (place < Math.ceil(at)) part.animate?.([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 300, delay: place * 32, easing: "cubic-bezier(.22, 1, .36, 1)" });
    });
  }
  /** The value under a point. Left of the first star means none. */
  function under(x: number) {
    const cells = Array.from(stars.current?.querySelectorAll("[data-star]") ?? []);
    for (let index = 0; index < cells.length; index++) {
      const box = cells[index].getBoundingClientRect();
      if (index === 0 && x < box.left - box.width / 3) return clearable ? 0 : step;
      if (x <= box.right || index === cells.length - 1) return half && x < box.left + box.width / 2 ? index + .5 : index + 1;
    }
    return rated;
  }

  function move(event: PointerEvent) {
    if (!live) return;
    const at = under(event.clientX);
    if (press.current) { if (at !== press.current.from) press.current.moved = true; if (press.current.moved) setPreview(at); return; }
    if (event.pointerType === "touch" || resting.current === at) return;
    resting.current = null;
    setPreview(at || null);
  }
  function release(event: PointerEvent) {
    const held = press.current;
    press.current = null;
    // A plain press is handled by the radio itself; a slide across the stars ends here.
    if (held?.moved) { slid.current = true; commit(under(event.clientX)); }
  }
  function leave() {
    if (press.current?.moved) return;
    press.current = null;
    resting.current = null;
    setPreview(null);
  }
  function keys(event: KeyboardEvent) {
    if (!live || event.ctrlKey || event.metaKey || event.altKey) return;
    const digit = Number(event.key);
    const at = (event.key === "Backspace" || event.key === "Delete") && clearable ? 0
      : event.key === "Home" ? step : event.key === "End" ? max
        : digit >= 1 && digit <= Math.min(max, 9) ? digit : undefined;
    if (at === undefined) return;
    event.preventDefault();
    commit(at);
    stars.current?.querySelector<HTMLInputElement>(`input[value="${at || step}"]`)?.focus();
  }

  return (
    <div className={cx(css.root, css[size], className)} data-disabled={disabled || undefined}>
      <span id={`${field}-label`} className={cx(css.label, hideLabel && css.hidden)}>{label}</span>
      <div className={css.row}>
        <div ref={stars} id={field} className={css.stars} role={readOnly ? "img" : "radiogroup"}
          aria-labelledby={readOnly ? undefined : `${field}-label`} aria-label={readOnly ? `${label}: ${read(rated)}` : undefined}
          aria-describedby={hint ? `${field}-hint` : undefined} aria-disabled={disabled || undefined}
          data-live={live || undefined} data-preview={preview !== null || undefined}
          onKeyDown={keys} onPointerMove={move} onPointerUp={release} onPointerLeave={leave}
          onPointerDown={event => {
            if (!live || event.button !== 0) return;
            slid.current = false;
            press.current = { from: under(event.clientX), moved: false };
          }}
          onPointerCancel={() => { press.current = null; setPreview(null); }}>
          {Array.from({ length: max }, (_, index) => (
            <span key={index} className={css.star} data-star="">
              <HugeiconsIcon icon={StarIcon} size={24} strokeWidth={1.6} aria-hidden className={css.empty} />
              <span className={css.full} aria-hidden="true"
                style={{ clipPath: `inset(0 ${100 - Math.max(0, Math.min(1, shown - index)) * 100}% 0 0)` }}>
                <HugeiconsIcon icon={StarIcon} size={24} strokeWidth={1.6} />
              </span>
              {!readOnly && steps.filter(at => Math.ceil(at) === index + 1).map(at => (
                <input key={at} type="radio" className={css.input} data-half={!Number.isInteger(at) || undefined}
                  name={`${field}-stars`} form={`${field}-none`} value={at} checked={at === rated} disabled={disabled}
                  aria-label={speak(at)} onChange={() => commit(at)}
                  // Arrow keys also raise a click, without a press; only a real one may clear.
                  onClick={event => { if (clearable && at === rated && event.detail > 0 && !slid.current) commit(0); }} />
              ))}
            </span>
          ))}
        </div>
        {!hideValue && (
          <span className={css.value} data-empty={shown <= 0 || undefined} aria-hidden="true">
            {/* Every wording is laid out in the same cell, so the row never changes width. */}
            {!readOnly && [0, ...steps].map(at => <span key={at} className={css.ghost}>{read(at)}</span>)}
            <span key={read(shown)} className={readOnly ? undefined : css.word}>{read(shown)}</span>
          </span>
        )}
      </div>
      {hint && <span id={`${field}-hint`} className={css.hint}>{hint}</span>}
      {!readOnly && <VisuallyHidden role="status">{cleared && rated === 0 ? "Rating cleared" : ""}</VisuallyHidden>}
      {name && !disabled && <input type="hidden" name={name} value={rated || ""} />}
    </div>
  );
}

export default Rating;
