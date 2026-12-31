/* UIFrame. MIT licence. */
"use client";

import { useId, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { VisuallyHidden, cx, springs, useControllable, useRoving, useReducedMotion } from "./core";
import css from "./BillingToggle.module.css";

export type BillingToggleOption = {
  value: string;
  label: string;
  /** Short savings note, such as "Save 20%". */
  badge?: string;
  /** Replaces the note once this option is chosen, such as "You save $48". */
  activeBadge?: string;
};

export type BillingToggleProps = {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  options?: readonly BillingToggleOption[];
  /** Accessible name of the group. */
  label?: string;
  size?: "md" | "lg";
  disabled?: boolean;
  className?: string;
};

const periods: readonly BillingToggleOption[] = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" }
];

export function BillingToggle({
  value, defaultValue, onChange, options = periods, label = "Billing period", size = "md", disabled = false, className
}: BillingToggleProps) {
  const [chosen, choose] = useControllable(value, defaultValue ?? options[0]?.value ?? "", onChange);
  const thumb = useId();
  const reduced = useReducedMotion();
  const roving = useRoving({ selector: '[role="radio"]', orientation: "both" });
  const stop = Math.max(0, options.findIndex(option => option.value === chosen));

  const pick = (next: string | undefined) => {
    if (!disabled && next !== undefined && next !== chosen) choose(next);
  };
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    roving(event);
    // In a radio group the arrows choose as they move.
    if (event.isDefaultPrevented()) pick((document.activeElement as HTMLElement | null)?.dataset.value);
  }

  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} data-size={size}
      className={cx(css.track, className)} onKeyDown={keys}>
      {options.map((option, index) => {
        const active = option.value === chosen;
        const note = active ? option.activeBadge ?? option.badge : option.badge;
        return (
          <button key={option.value} type="button" role="radio" aria-checked={active} data-value={option.value}
            disabled={disabled} tabIndex={index === stop ? 0 : -1} className={css.option} onClick={() => pick(option.value)}>
            {active && (
              <motion.span className={css.thumb} layoutId={thumb} layoutDependency={chosen} aria-hidden="true"
                style={{ borderRadius: size === "lg" ? 12 : 10 }} transition={reduced ? { duration: 0 } : springs.move} />
            )}
            <span>{option.label}</span>
            {note && (
              <span className={css.badge} data-active={active || undefined}>
                {/* Both wordings hold the space, so choosing never changes the width of the control. */}
                {[option.badge, option.activeBadge].map((text, slot) => text && (
                  <span key={slot} className={css.reserve} aria-hidden="true">{text}</span>
                ))}
                <AnimatePresence initial={false}>
                  <motion.span key={note} className={css.note}
                    initial={{ opacity: 0, y: reduced ? 0 : 6 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduced ? 0 : -6 }} transition={{ duration: reduced ? 0 : .18, ease: [.22, 1, .36, 1] }}>
                    {note}
                  </motion.span>
                </AnimatePresence>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export type BillingTogglePriceProps = {
  amount: number;
  /** Previous price, struck through. Shown only when it is higher than the amount. */
  was?: number;
  /** ISO 4217 code. */
  currency?: string;
  locale?: string;
  decimals?: number;
  /** Text after the price, such as "per month, billed yearly". */
  period?: string;
  className?: string;
};

const wheel = Array.from({ length: 10 }, (_, digit) => digit);

/** A price whose digits roll to the new amount when the billing period changes. */
export function BillingTogglePrice({
  amount, was, currency = "USD", locale = "en-US", decimals = 0, period, className
}: BillingTogglePriceProps) {
  const reduced = useReducedMotion();
  const format = new Intl.NumberFormat(locale, {
    style: "currency", currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals
  });
  const text = format.format(amount);
  const before = was !== undefined && was > amount ? format.format(was) : null;
  const glyphs = Array.from(text);

  return (
    <span className={cx(css.price, className)}>
      <VisuallyHidden>
        {text}{period ? ` ${period}` : ""}{before ? `, was ${before}` : ""}
      </VisuallyHidden>
      <span className={css.amount} aria-hidden="true">
        {glyphs.map((char, index) => {
          // Keyed from the right, so units stay units when the number gains a digit.
          const key = glyphs.length - index;
          return /\d/.test(char) ? (
            <span key={key} className={css.digit}>
              <span className={css.wheel} style={{ translate: `0 ${Number(char) * -10}%` }}>
                {wheel.map(digit => <span key={digit}>{digit}</span>)}
              </span>
            </span>
          ) : <span key={key}>{char}</span>;
        })}
      </span>
      <span className={css.aside} aria-hidden="true">
        <AnimatePresence initial={false} mode="popLayout">
          {before && (
            <motion.del key="was" className={css.was} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : .18 }}>{before}</motion.del>
          )}
          {period && (
            <motion.span key={period} layout={reduced ? false : "position"} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .18 }}>{period}</motion.span>
          )}
        </AnimatePresence>
      </span>
    </span>
  );
}

export default BillingToggle;
