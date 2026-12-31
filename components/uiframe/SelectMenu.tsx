/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, mergeRefs, useControllable } from "./core";
import { Field } from "./Field";
import {
  SelectMenuList, selectMenuMove, selectMenuOptionId, useSelectMenuOptions, useSelectMenuTypeahead,
  type SelectMenuChoice, type SelectMenuOption
} from "./SelectMenuList";
import css from "./SelectMenu.module.css";

export type SelectMenuProps = {
  options: readonly SelectMenuChoice[];
  /** The chosen value; "" when nothing is chosen. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Draws the label, hint and error around the control. Leave it out to place the control in your own `Field`. */
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "data-autofocus"?: string | boolean;
};

export function SelectMenu({
  options, value, defaultValue = "", onChange, label, hint, error, placeholder = "Select an option", size = "md",
  disabled = false, required = false, invalid, name, id, className, ref,
  "aria-label": ariaLabel, "aria-labelledby": labelledBy, "aria-describedby": describedBy, "data-autofocus": autofocus
}: SelectMenuProps) {
  const own = useId();
  const field = id ?? own;
  const listId = `${field}-list`;
  const trigger = useRef<HTMLButtonElement>(null);
  const choices = useSelectMenuOptions(options);
  const typeahead = useSelectMenuTypeahead();
  const [chosen, setChosen] = useControllable(value, defaultValue, onChange);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const index = choices.findIndex(option => option.value === chosen);
  const shown = choices[index];
  // The shown value arrives from the side of the list it was picked from: a later option rises, an earlier one drops.
  const [roll, setRoll] = useState({ index, way: "rise" });
  if (roll.index !== index) setRoll({ index, way: index < roll.index ? "drop" : "rise" });

  function show(at?: number) {
    if (disabled) return;
    setActive(at ?? (index >= 0 ? index : selectMenuMove(choices, -1, "Home") ?? -1));
    setOpen(true);
  }
  function pick(option: SelectMenuOption | undefined) {
    setOpen(false);
    if (option && !option.disabled && option.value !== chosen) setChosen(option.value);
  }

  function keys(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key === "Tab") { if (open) pick(choices[active]); return; }
    if (key === "Enter" || (key === " " && !typeahead.typing())) {
      event.preventDefault();
      if (open) pick(choices[active]); else show();
      return;
    }
    if (key.length === 1 && !event.altKey) {
      event.preventDefault();
      const match = typeahead.find(choices, open ? active : index, key);
      if (match !== undefined) { if (open) setActive(match); else show(match); }
      else if (!open) show();
      return;
    }
    if (event.altKey && key === "ArrowUp" && open) { event.preventDefault(); pick(choices[active]); return; }
    if (!open && (key === "ArrowDown" || key === "ArrowUp")) { event.preventDefault(); show(); return; }
    if (!open && key !== "Home" && key !== "End") return;
    const next = selectMenuMove(choices, active, key);
    if (next === undefined) return;
    event.preventDefault();
    if (open) setActive(next); else show(next);
  }

  const control = (
    <span className={cx(css.root, !label && className)}>
      <button ref={mergeRefs(trigger, ref)} id={field} type="button" role="combobox" disabled={disabled}
        className={cx(css.trigger, size === "sm" && css.sm)}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? selectMenuOptionId(listId, active) : undefined}
        aria-label={ariaLabel} aria-labelledby={labelledBy} aria-required={required || undefined}
        aria-invalid={invalid || !!error || undefined}
        aria-describedby={cx(describedBy, !!label && !!(error || hint) && `${field}-message`) || undefined}
        data-autofocus={autofocus}
        onClick={() => { if (open) setOpen(false); else show(); }} onKeyDown={keys} onBlur={() => setOpen(false)}>
        <span key={chosen} className={css.value} data-way={roll.way} data-empty={!shown || undefined}>
          {shown?.icon && <span className={css.icon} aria-hidden="true">{shown.icon}</span>}
          <span className={css.text}>{shown?.label ?? (chosen || placeholder)}</span>
        </span>
        <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
      </button>
      {name && !disabled && <input type="hidden" name={name} value={chosen} />}
      <SelectMenuList open={open} id={listId} label={label ?? ariaLabel ?? placeholder} labelledBy={labelledBy} anchor={trigger}
        options={choices} selected={[chosen]} active={active} onActive={setActive} onPick={pick}
        onDismiss={() => setOpen(false)} empty="No options" />
    </span>
  );

  if (!label) return control;
  return (
    <div className={cx(css.field, className)}>
      <Field label={label} htmlFor={field} hint={hint} error={error} required={required}>{control}</Field>
    </div>
  );
}

export default SelectMenu;
