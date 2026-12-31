/* UIFrame. MIT licence. */
"use client";

import { useId, useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, mergeRefs, springs, useControllable, useReducedMotion } from "./core";
import css from "./Checkbox.module.css";

export type CheckboxProps = Omit<
  ComponentPropsWithRef<"input">, "type" | "checked" | "defaultChecked" | "onChange" | "size" | "children"
> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  /** Some, but not all, of the things this box stands for are on. A press then reports `true` or `false` as usual. */
  indeterminate?: boolean;
  /** Visible label. Without it (or children) pass an aria-label. */
  label?: ReactNode;
  children?: ReactNode;
  /** Secondary line under the label. While `invalid` it is drawn as the reason, with an alert icon. */
  description?: ReactNode;
  invalid?: boolean;
};

// Three points each, so one mark can bend into the other.
const TICK = "M5 9.4 L7.7 12.1 L13 6.3";
const DASH = "M5.2 9 L9 9 L12.8 9";

export function Checkbox({
  checked, defaultChecked = false, onChange, indeterminate = false, label, children, description, invalid,
  disabled, className, style, id, ref, "aria-describedby": describedBy, "aria-labelledby": labelledBy, ...rest
}: CheckboxProps) {
  const own = useId();
  const field = id ?? own;
  const input = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();
  const [on, setOn] = useControllable(checked, defaultChecked, onChange);
  const text = label ?? children;
  const marked = on || indeterminate;

  // The mixed state only exists as a DOM property, and the browser clears it on every press.
  useLayoutEffect(() => { if (input.current) input.current.indeterminate = indeterminate; });

  return (
    <label className={cx(css.root, className)} style={style} data-disabled={disabled || undefined}>
      <span className={css.box}>
        <input {...rest} ref={mergeRefs(input, ref)} id={field} type="checkbox" className={css.input}
          checked={on} disabled={disabled} aria-invalid={invalid || undefined}
          aria-labelledby={labelledBy ?? (text ? `${field}-label` : undefined)}
          aria-describedby={cx(describedBy, !!description && `${field}-description`) || undefined}
          onChange={event => {
            const next = event.target.checked;
            event.target.indeterminate = indeterminate;
            setOn(next);
          }} />
        <span className={css.square} data-on={marked || undefined} aria-hidden="true">
          <svg viewBox="0 0 18 18" width="18" height="18" fill="none" focusable="false">
            <motion.path initial={false}
              animate={{ d: indeterminate ? DASH : TICK, pathLength: marked ? 1 : 0, opacity: marked ? 1 : 0 }}
              transition={reduced ? { duration: 0 } : { ...springs.snap, opacity: { duration: .08 } }}
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </span>
      {(text || description) && (
        <span className={css.copy}>
          {text && <span id={`${field}-label`} className={css.label}>{text}</span>}
          {description && (
            <span id={`${field}-description`} className={css.description} data-invalid={invalid || undefined}>
              {invalid && <HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={14} />}<span>{description}</span>
            </span>
          )}
        </span>
      )}
    </label>
  );
}

export default Checkbox;
