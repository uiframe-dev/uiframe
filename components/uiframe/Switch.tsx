/* UIFrame. MIT licence. */
"use client";

import { useId, type ComponentPropsWithRef, type ReactNode } from "react";
import { cx, useControllable } from "./core";
import css from "./Switch.module.css";

export type SwitchProps = Omit<
  ComponentPropsWithRef<"input">, "type" | "role" | "checked" | "defaultChecked" | "onChange" | "size" | "children"
> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  /** Visible label. Without it (or children) pass an aria-label. */
  label?: ReactNode;
  children?: ReactNode;
  /** Secondary line under the label. */
  description?: ReactNode;
  /** "start" puts the switch before its label; "end" fills the row and pins it to the far edge, for settings lists. */
  side?: "start" | "end";
};

export function Switch({
  checked, defaultChecked = false, onChange, label, children, description, side = "start",
  disabled, className, style, id, "aria-describedby": describedBy, "aria-labelledby": labelledBy, ...rest
}: SwitchProps) {
  const own = useId();
  const field = id ?? own;
  const [on, setOn] = useControllable(checked, defaultChecked, onChange);
  const text = label ?? children;

  return (
    <label className={cx(css.root, side === "end" && css.end, className)} style={style} data-disabled={disabled || undefined}>
      <span className={css.box}>
        <input {...rest} id={field} type="checkbox" role="switch" className={css.input} checked={on} disabled={disabled}
          aria-labelledby={labelledBy ?? (text ? `${field}-label` : undefined)}
          aria-describedby={cx(describedBy, !!description && `${field}-description`) || undefined}
          onChange={event => setOn(event.target.checked)} />
        <span className={css.track} aria-hidden="true"><span className={css.thumb} /></span>
      </span>
      {(text || description) && (
        <span className={css.copy}>
          {text && <span id={`${field}-label`} className={css.label}>{text}</span>}
          {description && <span id={`${field}-description`} className={css.description}>{description}</span>}
        </span>
      )}
    </label>
  );
}

export default Switch;
