/* UIFrame. MIT licence. */
"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence } from "motion/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "./Button";
import { Calendar, calendarMath, useCalendarToday, type CalendarRange, type CalendarWeekday } from "./Calendar";
import {
  cx, glyph, Portal, useAnchored, useControllable, useDismiss, useFocusTrap, useMediaQuery, useRoving
} from "./core";
import { DatePickerTrigger } from "./DatePickerTrigger";
import { FieldFrame, useFieldControl } from "./Field";
import { MorphSelectSurface } from "./MorphSelect";
import css from "./DateRangePicker.module.css";

/** Inclusive whole days. */
export type DateRangePickerValue = { start: Date; end: Date };
export type DateRangePickerPreset = { label: string; range: (today: Date) => DateRangePickerValue };

export type DateRangePickerProps = {
  /** Leave out inside a Field: its label, message and invalid state are used. */
  label?: string;
  value?: DateRangePickerValue | null;
  defaultValue?: DateRangePickerValue | null;
  /** Called on Apply. Picking days only changes a draft. */
  onChange?: (range: DateRangePickerValue) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  /** Shortcuts beside the calendar. Pass an empty array for none. */
  presets?: readonly DateRangePickerPreset[];
  min?: Date;
  max?: Date;
  /** Return true to block a day. A range never runs over a blocked day unless `spanBlocked` is set. */
  disabledDates?: (day: Date) => boolean;
  /** Lets a range run over blocked days, as long as both ends are open. */
  spanBlocked?: boolean;
  locale?: string;
  weekStartsOn?: CalendarWeekday;
  /** "auto" shows two months when the window has room for them. */
  months?: "auto" | 1 | 2;
  required?: boolean;
  disabled?: boolean;
  /** Submits `${name}-start` and `${name}-end` with a form as YYYY-MM-DD. */
  name?: string;
  id?: string;
  className?: string;
};

const { addDays, addMonths, sameDay, startOfDay, startOfMonth, toKey } = calendarMath;

export const dateRangePickerPresets: readonly DateRangePickerPreset[] = [
  { label: "Today", range: today => ({ start: today, end: today }) },
  { label: "Yesterday", range: today => ({ start: addDays(today, -1), end: addDays(today, -1) }) },
  { label: "Last 7 days", range: today => ({ start: addDays(today, -6), end: today }) },
  { label: "Last 30 days", range: today => ({ start: addDays(today, -29), end: today }) },
  { label: "This month", range: today => ({ start: startOfMonth(today), end: today }) },
  { label: "Last month", range: today => ({ start: addMonths(startOfMonth(today), -1), end: addDays(startOfMonth(today), -1) }) },
  { label: "Last 90 days", range: today => ({ start: addDays(today, -89), end: today }) },
  { label: "Year to date", range: today => ({ start: new Date(today.getFullYear(), 0, 1), end: today }) }
];

/** Whole days in a range, both ends included. Rounded, so a daylight saving change cannot drop one. */
const lengthOf = (range: DateRangePickerValue) => Math.round((range.end.getTime() - range.start.getTime()) / 864e5) + 1;

export function DateRangePicker({
  label, value: given, defaultValue = null, onChange, hint, error, placeholder = "Select dates",
  presets = dateRangePickerPresets, min, max, disabledDates, spanBlocked = false, locale = "en-US", weekStartsOn = 0, months = "auto",
  required = false, disabled: off = false, name, id, className
}: DateRangePickerProps) {
  const auto = useId();
  const outer = useFieldControl();
  const bare = label === undefined;
  const field = id ?? (bare ? outer.id : undefined) ?? auto;
  const disabled = off || (bare && !!outer.disabled);
  const today = useCalendarToday();
  const wide = useMediaQuery("(min-width: 780px)");
  const count = months === "auto" ? (wide ? 2 : 1) : wide ? months : 1;
  const [value, setValue] = useControllable<DateRangePickerValue | null>(
    given, defaultValue, onChange as ((next: DateRangePickerValue | null) => void) | undefined
  );
  const [draft, setDraft] = useState<CalendarRange | null>(null);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(38);
  // A negative gap lays the panel over the trigger, so the trigger itself appears to grow into it.
  const place = useAnchored(trigger, layer, open, { gap: -height });
  useDismiss(open, () => setOpen(false), [trigger, layer]);
  useFocusTrap(layer, open);
  const roving = useRoving({ selector: "[data-preset]", orientation: "both" });

  const before = useRef(value);
  const trend = useRef<1 | -1>(1);
  if (before.current?.start.getTime() !== value?.start.getTime() || before.current?.end.getTime() !== value?.end.getTime()) {
    trend.current = value && before.current && value.start < before.current.start ? -1 : 1;
    before.current = value;
  }
  const text = useMemo(() => ({
    full: new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric" }),
    brief: new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" })
  }), [locale]);
  function describe(range: DateRangePickerValue) {
    if (sameDay(range.start, range.end)) return text.full.format(range.start);
    const start = range.start.getFullYear() === range.end.getFullYear() ? text.brief : text.full;
    return `${start.format(range.start)} – ${text.full.format(range.end)}`;
  }

  function toggle(next: boolean) {
    if (next) {
      setDraft(value);
      setHeight(trigger.current?.offsetHeight ?? 38);
    }
    setOpen(next);
  }
  function keys(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" || open) return;
    event.preventDefault();
    toggle(true);
  }

  const complete = draft?.end ? { start: draft.start, end: draft.end } : null;
  /** A shortcut can only be offered when every day in it is open, or both ends when ranges may span blocked days. */
  function closed({ start, end }: DateRangePickerValue) {
    if ((min && start < startOfDay(min)) || (max && startOfDay(end) > startOfDay(max))) return true;
    if (!disabledDates) return false;
    if (spanBlocked) return disabledDates(start) || disabledDates(end);
    for (let day = startOfDay(start); day <= end; day = addDays(day, 1)) if (disabledDates(day)) return true;
    return false;
  }
  const offers = today ? presets.map(preset => {
    const range = preset.range(today);
    return {
      label: preset.label, range,
      active: !!complete && sameDay(range.start, complete.start) && sameDay(range.end, complete.end),
      off: closed(range)
    };
  }) : [];
  // Two presets can name the same days (the first of a month): only the first one is marked.
  const active = offers.findIndex(offer => offer.active);
  const tab = active >= 0 ? active : offers.findIndex(offer => !offer.off);
  const status = complete ? `${describe(complete)}` : draft ? `${text.full.format(draft.start)} – pick an end date` : "Pick a start date";

  return (
    <div className={cx(css.root, className)}>
      <FieldFrame label={label} htmlFor={field} hint={hint} error={error} required={required}>
        <DatePickerTrigger ref={trigger} id={field} popup="dialog" open={open} disabled={disabled}
          icon={<HugeiconsIcon icon={Calendar03Icon} {...glyph} />}
          text={value ? describe(value) : ""} placeholder={placeholder} trend={trend.current}
          invalid={!!error || undefined} required={required} className={css.trigger}
          aria-controls={open ? `${field}-layer` : undefined} onClick={() => toggle(!open)} onKeyDown={keys} />
      </FieldFrame>
      {name && <>
        <input type="hidden" name={`${name}-start`} value={value ? toKey(value.start) : ""} disabled={disabled} />
        <input type="hidden" name={`${name}-end`} value={value ? toKey(value.end) : ""} disabled={disabled} />
      </>}
      <Portal>
        <AnimatePresence>
          {open && (
            <MorphSelectSurface key="surface" anchor={trigger} layer={layer} place={place} fade
              width={count === 2 ? 730 : "min(344px, 100vw - 16px)"}
              id={`${field}-layer`} role="dialog" aria-label={label ?? "Dates"} className={css.layer} contentClassName={css.panel} data-months={count}>
              {offers.length > 0 && (
                <div className={css.presets} role="group" aria-label="Shortcuts" onKeyDown={roving}>
                  {offers.map((offer, index) => (
                    <button key={offer.label} type="button" data-preset="" className={css.preset} disabled={offer.off}
                      aria-pressed={index === active} tabIndex={index === tab ? 0 : -1}
                      onClick={() => setDraft(offer.range)}>
                      {offer.label}
                    </button>
                  ))}
                </div>
              )}
              <div className={css.days}>
                <Calendar mode="range" value={draft} onChange={setDraft} months={count} min={min} max={max}
                  disabledDates={disabledDates} spanBlocked={spanBlocked} locale={locale} weekStartsOn={weekStartsOn} label={label ?? "Dates"} autoFocus />
              </div>
              <div className={css.footer}>
                <p role="status">
                  <span>{status}</span>
                  {complete && <span className={css.length}>{lengthOf(complete)} {lengthOf(complete) === 1 ? "day" : "days"}</span>}
                </p>
                <div className={css.actions}>
                  <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button size="sm" disabled={!complete}
                    onClick={() => { if (complete) { setValue(complete); setOpen(false); } }}>Apply</Button>
                </div>
              </div>
            </MorphSelectSurface>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}

export default DateRangePicker;
