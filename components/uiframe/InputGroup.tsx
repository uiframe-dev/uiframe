/* UIFrame. MIT licence. */
"use client";

import {
  createContext, useContext, useId, useMemo, useRef, useState,
  type ComponentPropsWithRef, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref, type RefObject
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { Button, type ButtonProps } from "./Button";
import { CopyButton, type CopyButtonProps } from "./CopyButton";
import { useFieldControl } from "./Field";
import { SelectMenuList, selectMenuMove, selectMenuOptionId, useSelectMenuTypeahead, type SelectMenuOption } from "./SelectMenuList";
import { cx, glyph, mergeRefs, useControllable, useReducedMotion } from "./core";
import css from "./InputGroup.module.css";

type Shell = { box: RefObject<HTMLDivElement | null>; disabled: boolean; invalid?: boolean };
const ShellContext = createContext<Shell>({ box: { current: null }, disabled: false });

/** A Field around the group, the group itself and the part may each switch the part off. */
function useDisabled(own?: boolean): boolean {
  const { disabled } = useContext(ShellContext);
  return !!(useFieldControl().disabled || disabled || own);
}
const inputOf = (box: RefObject<HTMLDivElement | null>) => box.current?.querySelector<HTMLInputElement>("input:not(:disabled, [type='hidden'])");

export type InputGroupProps = ComponentPropsWithRef<"div"> & {
  /** Switches off the input and every part. A disabled `Field` around the group does the same. */
  disabled?: boolean;
  /** Marks the input as invalid. An error on the `Field` around the group does the same. */
  invalid?: boolean;
};

/** One field made of an input and the parts around it. Edge, corners and focus belong to the whole; a press beside the
 *  controls lands in the input. Put it in a `Field` for the label and messages. */
export function InputGroup({ disabled = false, invalid, className, onMouseDown, ref, children, ...rest }: InputGroupProps) {
  const box = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => mergeRefs(box, ref), [ref]);
  const shell = useMemo(() => ({ box, disabled, invalid }), [disabled, invalid]);

  // On mousedown, which a finger only sends after a tap: a scroll that starts on the field does not open the keyboard.
  function land(event: MouseEvent<HTMLDivElement>) {
    onMouseDown?.(event);
    const target = event.target as HTMLElement;
    // The picker's list is a child in React but not on the page.
    if (event.defaultPrevented || event.button || !event.currentTarget.contains(target) || target.closest("input, button, a, select, textarea")) return;
    const input = inputOf(box);
    if (!input) return;
    event.preventDefault();
    if (document.activeElement === input) return;
    input.focus();
    // The caret goes to the end that was pressed. Email and number inputs do not let it be placed.
    const after = !!(input.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING);
    try { const at = after ? input.value.length : 0; input.setSelectionRange(at, at); } catch { /* Left where the browser put it. */ }
  }

  return (
    <ShellContext value={shell}>
      <div {...rest} ref={refs} className={cx(css.group, className)} onMouseDown={land}>{children}</div>
    </ShellContext>
  );
}

export type InputGroupInputProps = ComponentPropsWithRef<"input"> & { invalid?: boolean };

/** The input. It takes the width the other parts leave. One per group. */
export function InputGroupInput({ invalid, className, id, disabled, "aria-describedby": describedBy, ...rest }: InputGroupInputProps) {
  const shell = useContext(ShellContext);
  const wiring = useFieldControl({ id, invalid: invalid ?? shell.invalid, describedBy, disabled: disabled || shell.disabled });
  return <input {...rest} {...wiring} className={cx(css.input, className)} />;
}

export type InputGroupAddonProps = ComponentPropsWithRef<"span"> & {
  /** "inline" sits in the field like an icon, a symbol or a unit. "segment" is a tinted cell at the edge, for fixed text that
   *  belongs to the value, such as https://. Give that one an id and name it in the input's aria-describedby. */
  variant?: "inline" | "segment";
};

/** Text, an icon or a shortcut beside the input. */
export function InputGroupAddon({ variant = "inline", className, ...rest }: InputGroupAddonProps) {
  return <span {...rest} className={cx(css.addon, css[variant], className)} />;
}

export type InputGroupButtonProps = Omit<ButtonProps, "size">;

/** An action inside the field, such as reveal, apply or test. */
export function InputGroupButton({ variant = "ghost", iconOnly, disabled, className, ...rest }: InputGroupButtonProps) {
  return (
    <span className={css.slot}>
      <Button {...rest} variant={variant} size="sm" iconOnly={iconOnly} disabled={useDisabled(disabled)}
        className={cx(css.button, iconOnly && css.square, className)} />
    </span>
  );
}

export type InputGroupCopyProps = Omit<CopyButtonProps, "variant" | "size">;

/** Copies a value and says so in place. Its words for a copy and for a failure fit the same width, so the input never moves. */
export function InputGroupCopy({ iconOnly, disabled, failedLabel = "Failed", className, ...rest }: InputGroupCopyProps) {
  return (
    <span className={css.slot}>
      <CopyButton {...rest} failedLabel={failedLabel} variant="ghost" size="sm" iconOnly={iconOnly} disabled={useDisabled(disabled)}
        className={cx(css.button, iconOnly && css.square, className)} />
    </span>
  );
}

export type InputGroupClearProps = {
  /** True while there is something to clear. */
  shown: boolean;
  onClear: () => void;
  label?: string;
  /** Stands in the same place while there is nothing to clear, such as a `Kbd` with the shortcut. */
  children?: ReactNode;
};

/** Empties the input and puts the caret back in it. Its place is always kept, so the text never moves while typing. */
export function InputGroupClear({ shown, onClear, label = "Clear", children }: InputGroupClearProps) {
  const { box } = useContext(ShellContext);
  const calm = useReducedMotion();
  const disabled = useDisabled();
  const small = { opacity: 0, scale: calm ? 1 : .7 };
  return (
    <span className={cx(css.slot, css.swap)}>
      <span className={css.rest} data-away={shown || undefined}>{children}</span>
      <AnimatePresence initial={false}>
        {shown && !disabled && (
          <motion.span key="clear" className={css.clear} initial={small} animate={{ opacity: 1, scale: 1 }} exit={{ ...small, pointerEvents: "none" }}
            transition={{ duration: calm ? 0 : .14, ease: [.22, 1, .36, 1] }}>
            <Button variant="ghost" size="sm" iconOnly className={cx(css.button, css.square)} aria-label={label}
              onClick={() => { onClear(); inputOf(box)?.focus(); }}>
              <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />
            </Button>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export type InputGroupSelectOption = {
  value: string;
  label: string;
  /** What the field shows, such as USD for US dollar. The list shows both. */
  short?: string;
  disabled?: boolean;
};
export type InputGroupSelectProps = {
  options: readonly InputGroupSelectOption[];
  /** The first option when left out. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible name, such as "Currency". */
  label: string;
  disabled?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** A picker that is part of the field, for a currency, a protocol or a unit. Its list is as wide as the field. */
export function InputGroupSelect({ options, value, defaultValue, onChange, label, disabled: own, name, className, ref }: InputGroupSelectProps) {
  const { box } = useContext(ShellContext);
  const disabled = useDisabled(own);
  const calm = useReducedMotion();
  const listId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [chosen, setChosen] = useControllable(value, defaultValue ?? options[0]?.value ?? "", onChange);
  const [asked, setOpen] = useState(false);
  // A button that is switched off sends no blur, so its list has to go with it.
  if (asked && disabled) setOpen(false);
  const open = asked && !disabled;
  const [active, setActive] = useState(-1);
  const index = options.findIndex(option => option.value === chosen);
  const shown = options[index];
  const shortOf = (option?: InputGroupSelectOption) => option?.short ?? option?.label ?? "";
  // The new value comes from the side of the list it was picked from.
  const [roll, setRoll] = useState({ index, way: 1 });
  if (roll.index !== index) setRoll({ index, way: index < roll.index ? -1 : 1 });

  const rows = useMemo<SelectMenuOption[]>(() => options.map(option => ({
    value: option.value, label: option.label, disabled: option.disabled,
    icon: option.short && option.short !== option.label ? <span className={css.code}>{option.short}</span> : undefined
  })), [options]);
  const shorts = useMemo<SelectMenuOption[]>(() => options.map(option => ({ value: option.value, label: shortOf(option), disabled: option.disabled })), [options]);
  // Both "euro" and "eur" find the euro.
  const byLabel = useSelectMenuTypeahead(), byShort = useSelectMenuTypeahead();

  function show(at?: number) {
    // Safari does not focus a pressed button, and the list needs its keys and its blur.
    trigger.current?.focus({ preventScroll: true });
    setActive(at ?? (index >= 0 ? index : selectMenuMove(rows, -1, "Home") ?? -1));
    setOpen(true);
  }
  function pick(option?: SelectMenuOption) {
    setOpen(false);
    if (option && !option.disabled && option.value !== chosen) setChosen(option.value);
  }
  function keys(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.ctrlKey || event.metaKey) return;
    const { key } = event;
    if (key === "Tab") { if (open) pick(rows[active]); return; }
    if (key === "Enter" || (key === " " && !byLabel.typing())) {
      event.preventDefault();
      if (open) pick(rows[active]); else show();
      return;
    }
    if (key.length === 1 && !event.altKey) {
      event.preventDefault();
      const from = open ? active : index;
      const long = byLabel.find(rows, from, key), short = byShort.find(shorts, from, key), match = long ?? short;
      if (match !== undefined) { if (open) setActive(match); else show(match); }
      return;
    }
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp") { event.preventDefault(); show(); }
      return;
    }
    if (event.altKey && key === "ArrowUp") { event.preventDefault(); pick(rows[active]); return; }
    const next = selectMenuMove(rows, active, key);
    if (next !== undefined) { event.preventDefault(); setActive(next); }
  }

  const shift = (way: number) => ({ opacity: 0, y: calm ? 0 : way * 8 });
  return (
    <>
      <button ref={mergeRefs(trigger, ref)} type="button" role="combobox" disabled={disabled} className={cx(css.addon, css.segment, css.trigger, className)}
        aria-label={shown ? `${label}, ${shown.label}` : label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? selectMenuOptionId(listId, active) : undefined}
        onClick={() => { if (open) setOpen(false); else show(); }} onKeyDown={keys} onBlur={() => setOpen(false)}>
        <span className={css.shown}>
          {/* Every option holds its width, so a choice never moves the text in the input. */}
          {options.map(option => <span key={option.value} className={css.sizer} aria-hidden="true">{shortOf(option)}</span>)}
          <AnimatePresence initial={false} custom={roll.way}>
            <motion.span key={chosen} custom={roll.way} variants={{ from: shift, rest: { opacity: 1, y: 0 }, to: (way: number) => shift(-way) }}
              initial="from" animate="rest" exit="to" transition={{ duration: calm ? 0 : .2, ease: [.22, 1, .36, 1] }}>{shortOf(shown)}</motion.span>
          </AnimatePresence>
        </span>
        <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} size={14} className={css.chevron} />
        {name && !disabled && <input type="hidden" name={name} value={chosen} />}
      </button>
      <SelectMenuList open={open} id={listId} label={label} anchor={box} options={rows} selected={[chosen]} active={active}
        onActive={setActive} onPick={pick} onDismiss={() => setOpen(false)} />
    </>
  );
}

export default InputGroup;
