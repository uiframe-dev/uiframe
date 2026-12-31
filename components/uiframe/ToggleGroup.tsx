/* UIFrame. MIT licence. */
"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { cx, springs, useControllable, useRoving, useReducedMotion } from "./core";
import css from "./ToggleGroup.module.css";

export type ToggleGroupOption = {
  value: string;
  /** Visible text, or the accessible name and tooltip when the group shows icons only. */
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
};

type Shared = {
  options: readonly (string | ToggleGroupOption)[];
  /** Accessible name of the group, such as "Text style". */
  label: string;
  /** Shows only the icons; labels become accessible names. */
  iconOnly?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
};

export type ToggleGroupProps = Shared & (
  | { multiple?: false; value?: string; defaultValue?: string; onChange?: (value: string) => void }
  | { multiple: true; value?: readonly string[]; defaultValue?: readonly string[]; onChange?: (value: string[]) => void }
);

const asList = (value: string | readonly string[] | undefined) =>
  value === undefined ? undefined : typeof value === "string" ? (value ? [value] : []) : value;

/** A compact row of toggle buttons. One of them is on (default), or any number with `multiple`. */
export function ToggleGroup(props: ToggleGroupProps) {
  const { options, label, iconOnly = false, size = "md", disabled = false, className, multiple = false } = props;
  const fill = useId();
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState<string | null>(null);
  const [on, setOn] = useControllable<readonly string[]>(asList(props.value), asList(props.defaultValue) ?? [], next => {
    if (props.multiple) props.onChange?.([...next]); else props.onChange?.(next[0] ?? "");
  });
  const items = options.map(option => typeof option === "string" ? { value: option, label: option } as ToggleGroupOption : option);
  const move = useRoving({ selector: "[data-item]", orientation: "both" });

  const reachable = items.filter(item => !item.disabled);
  const stop = (multiple && reachable.find(item => item.value === focused)
    || reachable.find(item => on.includes(item.value)) || reachable[0])?.value;

  function choose(value: string) {
    if (!multiple) { if (on[0] !== value) setOn([value]); return; }
    const next = new Set(on);
    if (!next.delete(value)) next.add(value);
    setOn(items.map(item => item.value).filter(item => next.has(item)));
  }
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    move(event);
    // One choice behaves like a radio group: the arrow keys choose as they move.
    const target = document.activeElement as HTMLElement | null;
    if (!multiple && event.defaultPrevented && target?.dataset.item !== undefined) choose(target.dataset.item);
  }

  return (
    <div role={multiple ? "group" : "radiogroup"} aria-label={label} aria-disabled={disabled || undefined}
      className={cx(css.group, css[size], iconOnly && css.icons, className)} onKeyDown={keys}>
      {items.map((item, index) => {
        const pressed = on.includes(item.value);
        return (
          <button key={item.value} type="button" className={css.item} data-item={item.value} data-on={pressed || undefined}
            role={multiple ? undefined : "radio"} aria-checked={multiple ? undefined : pressed}
            aria-pressed={multiple ? pressed : undefined}
            aria-label={iconOnly ? item.label : undefined} title={iconOnly ? item.label : undefined}
            disabled={disabled || item.disabled} tabIndex={item.value === stop ? 0 : -1}
            onFocus={() => setFocused(item.value)} onClick={() => choose(item.value)}>
            {multiple ? (
              // Neighbours that are both on join into one shape.
              <span className={css.fill} data-many="" data-before={pressed && on.includes(items[index - 1]?.value) || undefined}
                data-after={pressed && on.includes(items[index + 1]?.value) || undefined} />
            ) : pressed && (
              <motion.span className={css.fill} layoutId={fill} layoutDependency={on[0]} style={{ borderRadius: 10 }}
                transition={reduced ? { duration: 0 } : springs.move} />
            )}
            <span className={css.content}>
              {item.icon && <span className={css.icon} aria-hidden="true">{item.icon}</span>}
              {!iconOnly && item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default ToggleGroup;
