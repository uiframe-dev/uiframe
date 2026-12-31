/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "./Button";
import { Calendar, calendarMath, type CalendarWeekday } from "./Calendar";
import { cx, glyph, Portal, springs, useAnchored, useControllable, useDismiss, useFocusTrap, useReducedMotion } from "./core";
import { DatePickerTrigger } from "./DatePickerTrigger";
import { FieldFrame, useFieldControl } from "./Field";
import css from "./DatePicker.module.css";

export type DatePickerProps = {
  /** Leave out inside a Field: its label, message and invalid state are used. */
  label?: string;
  value?: Date | null;
  defaultValue?: Date | null;
  /** Receives null when the date is cleared. */
  onChange?: (day: Date | null) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  min?: Date;
  max?: Date;
  disabledDates?: (day: Date) => boolean;
  locale?: string;
  weekStartsOn?: CalendarWeekday;
  format?: Intl.DateTimeFormatOptions;
  showToday?: boolean;
  /** Offers a Clear action under the calendar. Default true, off for required fields. */
  clearable?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** Submits the day with a form as YYYY-MM-DD. */
  name?: string;
  id?: string;
  className?: string;
};

const standard: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };

export function DatePicker({
  label, value: given, defaultValue = null, onChange, hint, error, placeholder = "Select a date", min, max, disabledDates,
  locale = "en-US", weekStartsOn = 0, format = standard, showToday = false, required = false, clearable = !required,
  disabled: off = false, name, id, className
}: DatePickerProps) {
  const auto = useId();
  const outer = useFieldControl();
  const bare = label === undefined;
  const field = id ?? (bare ? outer.id : undefined) ?? auto;
  const disabled = off || (bare && !!outer.disabled);
  const reduced = useReducedMotion();
  const [value, setValue] = useControllable<Date | null>(given, defaultValue, onChange);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const linger = useRef(0);
  const place = useAnchored(trigger, layer, open, { gap: 6 });
  useDismiss(open, () => setOpen(false), [trigger, layer]);
  useFocusTrap(layer, open);
  useEffect(() => () => window.clearTimeout(linger.current), []);

  const before = useRef(value);
  const trend = useRef<1 | -1>(1);
  if (before.current?.getTime() !== value?.getTime()) {
    trend.current = value && before.current && value < before.current ? -1 : 1;
    before.current = value;
  }
  const shape = JSON.stringify(format);
  const text = useMemo(() => new Intl.DateTimeFormat(locale, format), [locale, shape]);

  function toggle(next: boolean) {
    window.clearTimeout(linger.current);
    setOpen(next);
  }
  function pick(day: Date) {
    setValue(day);
    window.clearTimeout(linger.current);
    // A beat for the disc to land on the chosen day before the calendar leaves.
    linger.current = window.setTimeout(() => setOpen(false), reduced ? 0 : 180);
  }
  function keys(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" || open) return;
    event.preventDefault();
    toggle(true);
  }

  return (
    <div className={cx(css.root, className)}>
      <FieldFrame label={label} htmlFor={field} hint={hint} error={error} required={required}>
        <DatePickerTrigger ref={trigger} id={field} popup="dialog" open={open} disabled={disabled}
          icon={<HugeiconsIcon icon={Calendar03Icon} {...glyph} />}
          text={value ? text.format(value) : ""} placeholder={placeholder} trend={trend.current}
          invalid={!!error || undefined} required={required}
          aria-controls={open ? `${field}-layer` : undefined} onClick={() => toggle(!open)} onKeyDown={keys} />
      </FieldFrame>
      {name && <input type="hidden" name={name} value={value ? calendarMath.toKey(value) : ""} disabled={disabled} />}
      <Portal>
        <AnimatePresence>
          {open && (
            <motion.div ref={layer} id={`${field}-layer`} role="dialog" aria-label={label ? `${label} calendar` : "Calendar"} className={css.layer}
              style={place.style}
              initial={{ opacity: 0, scale: reduced ? 1 : .96 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduced ? 1 : .98, transition: { duration: reduced ? 0 : .12 } }}
              transition={reduced ? { duration: 0 } : { ...springs.move, opacity: { duration: .14 } }}>
              <Calendar value={value} onChange={pick} min={min} max={max} disabledDates={disabledDates} locale={locale}
                weekStartsOn={weekStartsOn} showToday={showToday} autoFocus />
              {clearable && (
                <div className={css.footer}>
                  <span>{value
                    ? new Intl.DateTimeFormat(locale, { weekday: "long", month: "long", day: "numeric" }).format(value)
                    : "No date selected"}</span>
                  <Button variant="ghost" size="sm" disabled={!value} onClick={() => { setValue(null); toggle(false); }}>Clear</Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}

export default DatePicker;
