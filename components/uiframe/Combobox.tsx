/* UIFrame. MIT licence. */
"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { ArrowDown01Icon, Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { VisuallyHidden, cx, glyph, mergeRefs, useControllable } from "./core";
import { Field } from "./Field";
import {
  SelectMenuList, selectMenuMove, selectMenuOptionId, useSelectMenuOptions, type SelectMenuChoice, type SelectMenuOption
} from "./SelectMenuList";
import css from "./Combobox.module.css";

export type ComboboxProps = {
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
  /** Given, the host answers the search: `options` are shown as they come, without filtering here. */
  onSearch?: (text: string) => void;
  /** Results for the current text are on their way. */
  busy?: boolean;
  /** Shown when nothing matches. */
  empty?: ReactNode;
  /** Offers a button that empties the field. Default true. */
  clearable?: boolean;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "data-autofocus"?: string | boolean;
};

export function Combobox({
  options, value, defaultValue = "", onChange, label, hint, error, placeholder = "Search or select", onSearch, busy = false,
  empty = "No matches", clearable = true, disabled = false, required = false, invalid, name, id, className, ref,
  "aria-label": ariaLabel, "aria-describedby": describedBy, "data-autofocus": autofocus
}: ComboboxProps) {
  const own = useId();
  const field = id ?? own;
  const listId = `${field}-list`;
  const shell = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const choices = useSelectMenuOptions(options);
  const [chosen, setChosen] = useControllable(value, defaultValue, onChange);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // What is being typed. Null while the field simply shows the chosen label.
  const [text, setText] = useState<string | null>(null);

  // Searched options may no longer include the chosen one, so its label is remembered.
  const remembered = useRef<SelectMenuOption | undefined>(undefined);
  const current = choices.find(option => option.value === chosen)
    ?? (remembered.current?.value === chosen ? remembered.current : undefined);
  remembered.current = current;

  const term = (text ?? "").trim();
  const remote = !!onSearch;
  const results = useMemo(() => {
    if (!term || remote) return choices;
    const words = term.toLocaleLowerCase();
    return choices.filter(option => [option.label, option.description ?? "", ...(option.keywords ?? [])]
      .some(part => part.toLocaleLowerCase().includes(words)));
  }, [choices, term, remote]);
  // While typing, the first match is ready for Enter, unless the options still belong to an earlier search.
  const at = active >= results.length || active < 0 ? (term && !busy ? selectMenuMove(results, -1, "Home") ?? -1 : -1) : active;

  // Once a choice lands, its label is selected, so typing again starts a new search instead of adding to it.
  useLayoutEffect(() => {
    if (text === null && document.activeElement === input.current) input.current?.select();
  }, [text, chosen]);

  function show(index = results.findIndex(option => option.value === chosen)) {
    if (disabled) return;
    setActive(index);
    setOpen(true);
  }
  function close() {
    setOpen(false);
    setText(null);
    if (text !== null) onSearch?.("");
  }
  function pick(option: SelectMenuOption | undefined) {
    if (!option || option.disabled) return;
    remembered.current = option;
    close();
    if (option.value !== chosen) setChosen(option.value);
  }
  /** Leaving the field emptied means "nothing"; leaving a half-typed search keeps the previous choice. */
  function leave() {
    if (text === "" && clearable && chosen) setChosen("");
    close();
  }

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter") {
      if (!open) return;
      event.preventDefault();
      if (at >= 0) pick(results[at]); else if (!term) leave();
      return;
    }
    // Home and End belong to the caret here.
    if (!["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(event.key)) return;
    event.preventDefault();
    if (!open) { show(); return; }
    const next = selectMenuMove(results, at, event.key);
    if (next !== undefined) setActive(next);
  }

  const clear = clearable && !disabled && (!!chosen || !!text);
  const count = results.length;
  const control = (
    <span className={cx(css.root, !label && className)}>
      <span ref={shell} className={css.shell} data-open={open || undefined} data-disabled={disabled || undefined}
        data-invalid={invalid || !!error || undefined}
        onMouseDown={event => {
          // The whole shell acts as the field: a press on its edge or icons keeps focus in the text.
          if (event.target === input.current || (event.target as Element).closest("button")) return;
          event.preventDefault();
          if (disabled) return;
          input.current?.focus();
          if (open) close(); else show();
        }}>
        <span className={css.lead} aria-hidden="true">
          {busy ? <span className={css.spinner} />
            : text === null && current?.icon ? current.icon : <HugeiconsIcon icon={Search01Icon} {...glyph} />}
        </span>
        <input ref={mergeRefs(input, ref)} id={field} type="text" role="combobox" className={css.input} disabled={disabled}
          autoComplete="off" autoCorrect="off" spellCheck={false}
          value={text ?? current?.label ?? chosen} placeholder={current?.label ?? placeholder}
          aria-label={ariaLabel} aria-autocomplete="list" aria-haspopup="listbox" aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && at >= 0 ? selectMenuOptionId(listId, at) : undefined}
          aria-required={required || undefined} aria-invalid={invalid || !!error || undefined} aria-busy={busy || undefined}
          aria-describedby={cx(describedBy, !!label && !!(error || hint) && `${field}-message`) || undefined}
          data-autofocus={autofocus}
          onFocus={event => event.currentTarget.select()} onBlur={leave}
          onClick={event => { if (!open) { event.currentTarget.select(); show(); } }}
          onChange={event => {
            setText(event.target.value);
            onSearch?.(event.target.value);
            setActive(-1);
            setOpen(true);
          }}
          onKeyDown={keys} />
        {clear && (
          <button type="button" className={css.clear} aria-label="Clear" onMouseDown={event => event.preventDefault()}
            onClick={() => { close(); if (chosen) setChosen(""); input.current?.focus(); }}>
            <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />
          </button>
        )}
        <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
      </span>
      {name && !disabled && <input type="hidden" name={name} value={chosen} />}
      <VisuallyHidden role="status">
        {open && term && !busy ? count === 0 ? "No matches" : count === 1 ? "1 match" : `${count} matches` : ""}
      </VisuallyHidden>
      <SelectMenuList open={open} id={listId} label={label ?? ariaLabel ?? placeholder} anchor={shell} options={results}
        selected={[chosen]} active={at} onActive={setActive} onPick={pick} onDismiss={close} match={term}
        empty={busy ? "Searching" : empty} />
    </span>
  );

  if (!label) return control;
  return (
    <div className={cx(css.field, className)}>
      <Field label={label} htmlFor={field} hint={hint} error={error} required={required}>{control}</Field>
    </div>
  );
}

export default Combobox;
