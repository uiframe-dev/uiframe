/* UIFrame. MIT licence. */
"use client";

// The floating option list shared by SelectMenu, Combobox and MultiSelect. It never takes focus: the control that
// opened it keeps focus and points at the active option with aria-activedescendant.
import { useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Portal, cx, glyph, springs, useAnchored, useDismiss, useReducedMotion } from "./core";
import css from "./SelectMenuList.module.css";

export type SelectMenuOption = {
  value: string;
  label: string;
  /** Second line under the label. */
  description?: string;
  /** Leading 16px glyph or avatar. Decorative. */
  icon?: ReactNode;
  /** Extra words Combobox matches. */
  keywords?: readonly string[];
  /** Neighbouring options with the same group sit under one heading. */
  group?: string;
  disabled?: boolean;
};

/** What the option props accept: a plain string stands for a value that is its own label. */
export type SelectMenuChoice = string | SelectMenuOption;

export function useSelectMenuOptions(options: readonly SelectMenuChoice[]): SelectMenuOption[] {
  return useMemo(() => options.map(option => typeof option === "string" ? { value: option, label: option } : option), [options]);
}

/** The index a movement key leads to, skipping disabled options. Undefined when the key does not move. */
export function selectMenuMove(options: readonly SelectMenuOption[], active: number, key: string): number | undefined {
  const usable = options.flatMap((option, index) => option.disabled ? [] : [index]);
  if (!usable.length) return undefined;
  const last = usable.length - 1;
  const at = usable.indexOf(active);
  switch (key) {
    case "ArrowDown": return usable[at < 0 ? 0 : Math.min(at + 1, last)];
    case "ArrowUp": return usable[at < 0 ? last : Math.max(at - 1, 0)];
    case "PageDown": return usable[Math.min(Math.max(at, 0) + 10, last)];
    case "PageUp": return usable[Math.max(at - 10, 0)];
    case "Home": return usable[0];
    case "End": return usable[last];
    default: return undefined;
  }
}

/** Finds the option whose label starts with what was typed in the last moment, starting after the current one. */
export function useSelectMenuTypeahead() {
  const recent = useRef({ term: "", time: 0 });
  return {
    /** A space typed mid-word belongs to the search, not to the "choose" action. */
    typing: () => recent.current.term !== "" && performance.now() - recent.current.time < 600,
    find(options: readonly SelectMenuOption[], active: number, key: string): number | undefined {
      const now = performance.now();
      const before = now - recent.current.time < 600 ? recent.current.term : "";
      const letter = key.toLocaleLowerCase();
      // The same letter again steps through the matches instead of searching for "aa".
      const term = before === letter ? letter : before + letter;
      recent.current = { term, time: now };
      const from = term.length === 1 ? active + 1 : Math.max(active, 0);
      for (let step = 0; step < options.length; step++) {
        const index = (from + step) % options.length;
        if (!options[index].disabled && options[index].label.toLocaleLowerCase().startsWith(term)) return index;
      }
      return undefined;
    }
  };
}

export type SelectMenuListProps = {
  open: boolean;
  id: string;
  /** Accessible name of the list. */
  label?: string;
  labelledBy?: string;
  /** The box the list hangs from and matches in width. */
  anchor: RefObject<HTMLElement | null>;
  options: readonly SelectMenuOption[];
  selected: readonly string[];
  active: number;
  onActive: (index: number) => void;
  onPick: (option: SelectMenuOption) => void;
  onDismiss: (reason: "escape" | "outside") => void;
  multiple?: boolean;
  /** Text to emphasise inside the labels. */
  match?: string;
  /** Shown when there are no options. */
  empty?: ReactNode;
};

export const selectMenuOptionId = (listId: string, index: number) => `${listId}-${index}`;

function Marked({ text, match }: { text: string; match?: string }) {
  const at = match ? text.toLocaleLowerCase().indexOf(match.toLocaleLowerCase()) : -1;
  if (at < 0 || !match) return text;
  return <>{text.slice(0, at)}<mark className={css.mark}>{text.slice(at, at + match.length)}</mark>{text.slice(at + match.length)}</>;
}

function Panel({
  id, label, labelledBy, anchor, options, selected, active, onActive, onPick, onDismiss, multiple, match, empty
}: Omit<SelectMenuListProps, "open">) {
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const byPointer = useRef(false);
  const reduced = useReducedMotion();
  const place = useAnchored(anchor, panel, true, { matchWidth: true });
  useDismiss(true, onDismiss, [anchor, panel]);

  // Keep the active option in view when a key moved it. Under the pointer it is in view already.
  useLayoutEffect(() => {
    if (byPointer.current) { byPointer.current = false; return; }
    const box = list.current;
    const row = active < 0 ? null : document.getElementById(selectMenuOptionId(id, active));
    if (!box || !row) return;
    const top = row.offsetTop, bottom = top + row.offsetHeight;
    // The first row brings its group heading along.
    if (active === 0) box.scrollTop = 0;
    else if (top < box.scrollTop) box.scrollTop = top - 4;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight + 4;
  }, [active, id, options]);

  const groups: { name?: string; rows: { option: SelectMenuOption; index: number }[] }[] = [];
  options.forEach((option, index) => {
    const tail = groups[groups.length - 1];
    if (tail && tail.name === option.group) tail.rows.push({ option, index });
    else groups.push({ name: option.group, rows: [{ option, index }] });
  });

  const row = ({ option, index }: { option: SelectMenuOption; index: number }) => {
    const chosen = selected.includes(option.value);
    return (
      <div key={option.value} id={selectMenuOptionId(id, index)} role="option" className={css.option}
        aria-selected={chosen} aria-disabled={option.disabled || undefined} data-active={index === active || undefined}
        onPointerMove={event => {
          // Scrolling under a resting pointer also reports a move; only a real one may take the highlight.
          if (option.disabled || index === active || event.pointerType === "touch" || (!event.movementX && !event.movementY)) return;
          byPointer.current = true;
          onActive(index);
        }}
        onClick={() => { if (!option.disabled) onPick(option); }}>
        {option.icon && <span className={css.icon} aria-hidden="true">{option.icon}</span>}
        <span className={css.text}>
          <span><Marked text={option.label} match={match} /></span>
          {option.description && <span className={css.description}>{option.description}</span>}
        </span>
        <span className={css.tick} data-on={chosen || undefined}><HugeiconsIcon icon={Tick02Icon} {...glyph} /></span>
      </div>
    );
  };

  return (
    <motion.div ref={panel} className={css.panel} style={place.style} data-side={place.side}
      initial={{ opacity: 0, scale: reduced ? 1 : .97 }} animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: reduced ? 1 : .985, transition: { duration: reduced ? 0 : .08 } }}
      transition={reduced ? { duration: 0 } : { ...springs.snap, opacity: { duration: .14 } }}
      // Focus belongs to the control, so a press in here must not take it.
      onMouseDown={event => event.preventDefault()}>
      <div ref={list} id={id} role="listbox" className={cx(css.list, !options.length && css.bare)}
        aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy} aria-multiselectable={multiple || undefined}>
        {groups.map((group, index) => group.name === undefined ? group.rows.map(row) : (
          <div key={`${group.name}-${index}`} role="group" aria-labelledby={`${id}-group-${index}`} className={css.group}>
            <div id={`${id}-group-${index}`} role="presentation" className={css.heading}>{group.name}</div>
            {group.rows.map(row)}
          </div>
        ))}
      </div>
      {!options.length && <div className={css.empty}>{empty}</div>}
    </motion.div>
  );
}

export function SelectMenuList({ open, ...rest }: SelectMenuListProps) {
  return <Portal><AnimatePresence>{open && <Panel key="panel" {...rest} />}</AnimatePresence></Portal>;
}

export default SelectMenuList;
