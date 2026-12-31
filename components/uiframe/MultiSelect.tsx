/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { VisuallyHidden, cx, glyph, mergeRefs, springs, useControllable, useReducedMotion } from "./core";
import { Field, useFieldControl } from "./Field";
import {
  SelectMenuList, selectMenuMove, selectMenuOptionId, useSelectMenuOptions, useSelectMenuTypeahead,
  type SelectMenuChoice, type SelectMenuOption
} from "./SelectMenuList";
import css from "./MultiSelect.module.css";

export type MultiSelectProps = {
  options: readonly SelectMenuChoice[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** Receives the chosen values in the order of `options`. */
  onChange?: (value: string[]) => void;
  /** Draws the label, hint and error around the control. Leave it out to place the control in your own `Field`. */
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  /** Chips shown before the rest become "+3". Default 2. */
  maxVisible?: number;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits one entry per chosen value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "data-autofocus"?: string | boolean;
};

const none: readonly string[] = [];

export function MultiSelect({
  options, value, defaultValue = none, onChange, label, hint, error, placeholder = "Select options", maxVisible = 2,
  disabled: off = false, required = false, invalid, name, id, className, ref,
  "aria-label": ariaLabel, "aria-describedby": describedBy, "data-autofocus": autofocus
}: MultiSelectProps) {
  const own = useId();
  // Without a label of its own the control belongs to the Field around it, and takes its id, message and state from there.
  const outer = useFieldControl();
  const bare = !label;
  const field = id ?? (bare ? outer.id : undefined) ?? own;
  const disabled = off || (bare && !!outer.disabled);
  const listId = `${field}-list`;
  const shell = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const choices = useSelectMenuOptions(options);
  const typeahead = useSelectMenuTypeahead();
  const [chosen, setChosen] = useControllable<readonly string[]>(value, defaultValue, onChange as (next: readonly string[]) => void);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const nameOf = (item: string) => choices.find(option => option.value === item)?.label ?? item;
  const visible = chosen.slice(0, maxVisible);
  const more = chosen.length - visible.length;

  function show(at?: number) {
    if (disabled) return;
    const first = choices.findIndex(option => chosen.includes(option.value) && !option.disabled);
    setActive(at ?? (first >= 0 ? first : selectMenuMove(choices, -1, "Home") ?? -1));
    setOpen(true);
  }
  function toggle(option: SelectMenuOption | undefined) {
    if (!option || option.disabled) return;
    const next = new Set(chosen);
    if (!next.delete(option.value)) next.add(option.value);
    // Values the options do not list are kept, at the end.
    const listed = choices.filter(item => next.has(item.value)).map(item => item.value);
    setChosen([...listed, ...[...next].filter(item => !listed.includes(item))]);
  }

  function keys(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key === "Enter" || (key === " " && !typeahead.typing())) {
      event.preventDefault();
      if (open) toggle(choices[active]); else show();
      return;
    }
    if (key.length === 1 && !event.altKey) {
      event.preventDefault();
      const match = typeahead.find(choices, active, key);
      if (open && match !== undefined) setActive(match); else if (!open) show(match);
      return;
    }
    if (event.altKey && key === "ArrowUp" && open) { event.preventDefault(); setOpen(false); return; }
    if (!open && (key === "ArrowDown" || key === "ArrowUp")) { event.preventDefault(); show(); return; }
    if (!open) return;
    const next = selectMenuMove(choices, active, key);
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  }

  // Each chip lives in a slot that opens and closes its width, so the chips beside it slide instead of jumping.
  const slot = {
    className: css.slot,
    initial: { width: reduced ? "auto" : 0, opacity: 0 }, animate: { width: "auto", opacity: 1 },
    exit: { width: reduced ? "auto" : 0, opacity: 0 },
    transition: reduced ? { duration: 0 } : { ...springs.move, opacity: { duration: .12 } }
  };
  const clear = chosen.length > 0 && !disabled;
  const control = (
    <span className={cx(css.root, bare && className)}>
      <span ref={shell} className={css.shell} data-clear={clear || undefined} data-filled={chosen.length > 0 || undefined}>
        <button ref={mergeRefs(trigger, ref)} id={field} type="button" role="combobox" className={css.trigger} disabled={disabled}
          aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
          aria-activedescendant={open && active >= 0 ? selectMenuOptionId(listId, active) : undefined}
          aria-label={ariaLabel} aria-required={required || (bare && outer["aria-required"]) || undefined}
          aria-invalid={invalid || !!error || (bare && outer["aria-invalid"]) || undefined}
          aria-describedby={cx(describedBy, bare ? outer["aria-describedby"] : !!(error || hint) && `${field}-message`) || undefined}
          data-autofocus={autofocus}
          onClick={() => { if (open) setOpen(false); else show(); }} onKeyDown={keys} onBlur={() => setOpen(false)}>
          <VisuallyHidden>{chosen.length ? chosen.map(nameOf).join(", ") : placeholder}</VisuallyHidden>
          <span className={css.value} aria-hidden="true">
            <AnimatePresence initial={false}>
              {visible.map(item => (
                <motion.span key={item} {...slot}><span className={css.chip}>{nameOf(item)}</span></motion.span>
              ))}
              {more > 0 && <motion.span key="+" {...slot} className={cx(css.slot, css.rest)}><span className={css.chip}>+{more}</span></motion.span>}
            </AnimatePresence>
            {!chosen.length && <span className={css.placeholder}>{placeholder}</span>}
          </span>
        </button>
        {clear && (
          <button type="button" className={css.clear} aria-label={`Clear ${label ?? ariaLabel ?? "selection"}`}
            onClick={() => { setChosen([]); trigger.current?.focus(); }}>
            <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />
          </button>
        )}
        <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
      </span>
      {name && !disabled && chosen.map(item => <input key={item} type="hidden" name={name} value={item} />)}
      <SelectMenuList open={open} id={listId} label={label ?? ariaLabel ?? placeholder} anchor={shell} options={choices}
        selected={chosen} active={active} onActive={setActive} onPick={toggle} onDismiss={() => setOpen(false)} multiple
        empty="No options" />
    </span>
  );

  if (bare) return control;
  return (
    <div className={cx(css.field, className)}>
      <Field label={label} htmlFor={field} hint={hint} error={error} required={required} disabled={disabled}>{control}</Field>
    </div>
  );
}

export default MultiSelect;
