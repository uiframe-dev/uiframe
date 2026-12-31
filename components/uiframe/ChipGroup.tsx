/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, springs, useControllable, useRoving, useReducedMotion } from "./core";
import css from "./ChipGroup.module.css";

export type ChipGroupOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** How many results this choice covers. */
  count?: number;
  disabled?: boolean;
};

export type ChipGroupProps = {
  options: readonly (string | ChipGroupOption)[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** Receives the chosen values in the order of `options`. */
  onChange?: (value: string[]) => void;
  /** Accessible name of the group, such as "Topics". */
  label: string;
  /** Several chips at once (default), or one. A chosen chip can always be cleared by pressing it again. */
  multiple?: boolean;
  /** Chips shown before the rest fold behind "+3 more". Chosen chips never fold away. */
  maxVisible?: number;
  disabled?: boolean;
  className?: string;
};

const MORE = "\u0000more";
const none: readonly string[] = [];

export function ChipGroup({
  options, value, defaultValue = none, onChange, label, multiple = true, maxVisible = Infinity, disabled = false, className
}: ChipGroupProps) {
  const group = useId();
  const reduced = useReducedMotion();
  const [chosen, setChosen] = useControllable<readonly string[]>(value, defaultValue, next => onChange?.([...next]));
  const [open, setOpen] = useState(false);
  // Chosen when the set folded: these stay in view, so clearing one never makes it vanish under the pointer.
  const [kept, setKept] = useState<readonly string[]>(chosen);
  const [focused, setFocused] = useState<string | null>(null);
  const move = useRoving({ selector: "[data-chip]", orientation: "both" });

  // The box follows its rows, so opening the rest or wrapping onto a new line never makes the page jump.
  const rows = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ height: number | "auto"; known: boolean }>({ height: "auto", known: false });
  useEffect(() => {
    const node = rows.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setBox(last => ({ height: node.offsetHeight, known: last.height !== "auto" })));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const chips = options.map(option => typeof option === "string" ? { value: option, label: option } as ChipGroupOption : option);
  const folds = chips.length > maxVisible;
  const visible = !folds || open ? chips
    : chips.filter((chip, index) => index < maxVisible || kept.includes(chip.value) || chosen.includes(chip.value));
  const hidden = chips.length - visible.length;
  const more = folds && (open || hidden > 0);
  const reachable = [...visible.filter(chip => !chip.disabled && !disabled).map(chip => chip.value), ...(more ? [MORE] : [])];
  const stop = focused !== null && reachable.includes(focused) ? focused
    : reachable.find(item => chosen.includes(item)) ?? reachable[0];

  function toggle(item: string) {
    const on = chosen.includes(item);
    if (!multiple) setChosen(on ? [] : [item]);
    else setChosen(chips.filter(chip => chip.value === item ? !on : chosen.includes(chip.value)).map(chip => chip.value));
  }

  const signature = `${open}|${chosen.join("\u0000")}|${visible.length}`;
  const glide = {
    layoutDependency: signature,
    transition: reduced ? { duration: 0 } : { layout: springs.move, opacity: { duration: .14 }, scale: springs.snap }
  };
  const still = reduced ? 1 : .92;

  return (
    <LayoutGroup id={group}>
      <motion.div className={cx(css.root, className)} initial={false} animate={{ height: box.height }}
        transition={reduced || !box.known ? { duration: 0 } : springs.settle}>
        <div ref={rows} role="group" aria-label={label} className={css.rows} onKeyDown={move}>
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map(chip => {
              const on = chosen.includes(chip.value);
              return (
                <motion.button key={chip.value} type="button" layout {...glide} style={{ borderRadius: 22 }}
                  className={css.chip} data-chip="" aria-pressed={on} disabled={disabled || chip.disabled}
                  tabIndex={stop === chip.value ? 0 : -1}
                  initial={{ opacity: 0, scale: still }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: still, transition: { duration: reduced ? 0 : .1 } }}
                  onFocus={() => setFocused(chip.value)} onClick={() => toggle(chip.value)}>
                  {on ? (
                    <motion.span layout="position" {...glide} className={css.tick} aria-hidden="true">
                      <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={2} />
                    </motion.span>
                  ) : chip.icon && <motion.span layout="position" {...glide} className={css.icon} aria-hidden="true">{chip.icon}</motion.span>}
                  <motion.span layout="position" {...glide} className={css.label}>{chip.label}</motion.span>
                  {chip.count !== undefined && (
                    <motion.span layout="position" {...glide} className={css.count}>{chip.count.toLocaleString("en-US")}</motion.span>
                  )}
                </motion.button>
              );
            })}
            {more && (
              <motion.button key={MORE} type="button" layout {...glide} style={{ borderRadius: 22 }}
                className={cx(css.chip, css.more)} data-chip="" aria-expanded={open} tabIndex={stop === MORE ? 0 : -1}
                onFocus={() => setFocused(MORE)} onClick={() => { if (open) setKept(chosen); setOpen(!open); }}>
                <motion.span key={open ? "less" : hidden} layout="position" {...glide} className={css.label}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {open ? "Show less" : `+${hidden} more`}
                </motion.span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </LayoutGroup>
  );
}

export default ChipGroup;
