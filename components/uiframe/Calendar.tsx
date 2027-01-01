/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "./Button";
import { cx, glyph, springs, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import css from "./Calendar.module.css";

/** Inclusive whole days. `end` is null while only the first day has been picked. */
export type CalendarRange = { start: Date; end: Date | null };
export type CalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

type CalendarShared = {
  /** Visible month (the first one when several are shown). Leave out to let the calendar own it. */
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  /** First and last selectable days. */
  min?: Date;
  max?: Date;
  /** Return true to block a day. */
  disabledDates?: (day: Date) => boolean;
  disabled?: boolean;
  locale?: string;
  /** 0 is Sunday, 1 is Monday. */
  weekStartsOn?: CalendarWeekday;
  /** Months shown side by side. */
  months?: 1 | 2;
  /** Adds a button that brings back the current month. */
  showToday?: boolean;
  /** Marks the current day with data-autofocus, for a layer that moves focus into the calendar. */
  autoFocus?: boolean;
  /** Accessible name of the whole calendar. */
  label?: string;
  className?: string;
};
export type CalendarSingleProps = CalendarShared & {
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (day: Date) => void;
};
export type CalendarRangeProps = CalendarShared & {
  mode: "range";
  value?: CalendarRange | null;
  defaultValue?: CalendarRange | null;
  onChange?: (range: CalendarRange) => void;
  /** Lets a range run over blocked days, as long as both ends are open. By default it stops before them. */
  spanBlocked?: boolean;
};
export type CalendarProps = CalendarSingleProps | CalendarRangeProps;

const startOfDay = (day: Date) => new Date(day.getFullYear(), day.getMonth(), day.getDate());
const startOfMonth = (day: Date) => new Date(day.getFullYear(), day.getMonth(), 1);
const addDays = (day: Date, count: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate() + count);
/** Keeps the day of the month where it exists: 31 January plus one month is the last day of February. */
const addMonths = (day: Date, count: number) => {
  const last = new Date(day.getFullYear(), day.getMonth() + count + 1, 0).getDate();
  return new Date(day.getFullYear(), day.getMonth() + count, Math.min(day.getDate(), last));
};
const monthsBetween = (from: Date, to: Date) => (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
/** Local calendar day as YYYY-MM-DD. */
const toKey = (day: Date) =>
  `${String(day.getFullYear()).padStart(4, "0")}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
const sameDay = (a?: Date | null, b?: Date | null) => !!a && !!b && toKey(a) === toKey(b);

/** Whole-day date arithmetic in local time, shared by the date controls. */
export const calendarMath = { startOfDay, startOfMonth, addDays, addMonths, monthsBetween, sameDay, toKey };

function watchToday(notify: () => void) {
  let timer = 0;
  const arm = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { notify(); arm(); }, addDays(new Date(), 1).getTime() - Date.now() + 50);
  };
  const wake = () => { if (!document.hidden) { notify(); arm(); } };
  arm();
  document.addEventListener("visibilitychange", wake);
  return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", wake); };
}

/** The viewer's local day. Null during server render and hydration, and kept current across midnight. */
export function useCalendarToday(): Date | null {
  const key = useSyncExternalStore(watchToday, () => toKey(new Date()), () => "");
  return useMemo(() => {
    if (!key) return null;
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  }, [key]);
}

type Mark = "single" | "start" | "middle" | "end";
type PaneProps = {
  months: Date[];
  weekStartsOn: number;
  range: boolean;
  today: Date | null;
  stop: string;
  autoFocus: boolean;
  blocked: (day: Date) => boolean;
  /** First and last day of the highlight, for the bars behind the weeks. */
  span: [Date, Date] | null;
  mark: (day: Date) => { band?: Mark; disc: boolean; chosen: boolean; far?: boolean };
  name: Intl.DateTimeFormat;
  title: Intl.DateTimeFormat;
  weekdays: { short: string; long: string }[];
  onPick: (day: Date) => void;
  onPoint: (day: Date | null) => void;
  onKey: (event: KeyboardEvent, day: Date) => void;
  onFocusDay: (day: Date) => void;
};

function weeksOf(month: Date, weekStartsOn: number) {
  const lead = (month.getDay() - weekStartsOn + 7) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return { first: addDays(month, -lead), rows: Math.ceil((lead + length) / 7) };
}

/** The highlight behind one week. It is always there, so it can stretch and shrink: with no days it waits at the edge the range arrives from. */
function Bar({ week, month, span }: { week: Date; month: Date; span: [Date, Date] | null }) {
  const from = month > week ? month : week, last = addDays(addMonths(month, 1), -1), end = addDays(week, 6);
  const to = last < end ? last : end;
  let a = 0, b = -1;
  if (span) {
    if (span[0] > to) a = 7, b = 6;
    else if (span[1] >= from) {
      a = (span[0] > from ? span[0] : from).getDay() - week.getDay();
      b = (span[1] < to ? span[1] : to).getDay() - week.getDay();
      a = (a + 7) % 7;
      b = (b + 7) % 7;
    }
  }
  return <span aria-hidden="true" className={css.bar} data-on={b >= a || undefined} style={{ "--from": a, "--to": 6 - b } as CSSProperties} />;
}

/** One screenful of months. While it slides out it is inert, so focus and screen readers only find the current one. */
function Pane({ months, weekStartsOn, range, today, stop, autoFocus, blocked, span, mark, name, title, weekdays, ...on }: PaneProps) {
  const present = useIsPresent();
  const glide = useId();
  const reduced = useReducedMotion();
  return (
    <div className={css.pane} inert={!present} onPointerLeave={() => on.onPoint(null)}>
      {months.map(month => {
        const { first, rows } = weeksOf(month, weekStartsOn);
        const count = range ? rows : 6;
        return (
          <div key={toKey(month)} role="grid" aria-label={title.format(month)} className={css.grid}>
            <div role="row" className={css.week}>
              {weekdays.map(day => (
                <span key={day.long} role="columnheader" aria-label={day.long} className={css.weekday}>{day.short}</span>
              ))}
            </div>
            {Array.from({ length: count }, (_, row) => (
              <div key={row} role="row" className={css.week}>
                {range && <Bar week={addDays(first, row * 7)} month={month} span={span} />}
                {Array.from({ length: 7 }, (_, column) => {
                  const day = addDays(first, row * 7 + column);
                  const outside = day.getMonth() !== month.getMonth();
                  if (outside && range) return <span key={column} role="gridcell" className={css.blank} />;
                  const key = toKey(day);
                  const { band, disc, chosen, far } = mark(day);
                  const off = blocked(day);
                  const current = !outside && key === stop;
                  return (
                    <button key={column} type="button" role="gridcell" data-day={key}
                      className={css.day} tabIndex={current ? 0 : -1}
                      data-autofocus={(autoFocus && current) || undefined}
                      data-outside={outside || undefined} data-today={sameDay(day, today) || undefined}
                      data-band={band} data-far={far || undefined} data-disc={disc || undefined}
                      aria-label={name.format(day)} aria-selected={chosen} aria-disabled={off || undefined}
                      aria-current={sameDay(day, today) ? "date" : undefined}
                      onClick={() => { if (!off) on.onPick(day); }}
                      onPointerEnter={event => { if (event.pointerType === "mouse") on.onPoint(day); }}
                      onFocus={() => on.onFocusDay(day)}
                      onKeyDown={event => on.onKey(event, day)}>
                      {disc && (
                        <motion.span className={css.disc} layoutId={`${glide}-${band === "end" ? "end" : "start"}`}
                          transition={reduced ? { duration: 0 } : springs.move} />
                      )}
                      <span className={css.number}>{day.getDate()}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function Calendar(props: CalendarProps) {
  const {
    min, max, disabledDates, disabled = false, locale = "en-US", weekStartsOn = 0, months = 1,
    showToday = false, autoFocus = false, label, className
  } = props;
  const range = props.mode === "range";
  const reduced = useReducedMotion();
  const today = useCalendarToday();
  const root = useRef<HTMLDivElement>(null);

  const [value, setValue] = useControllable<Date | CalendarRange | null>(
    props.value, props.defaultValue ?? null, props.onChange as ((next: Date | CalendarRange | null) => void) | undefined
  );
  const from = value instanceof Date ? value : value?.start ?? null;
  const to = value instanceof Date ? null : value?.end ?? null;

  const lowest = min && startOfDay(min), highest = max && startOfDay(max);
  /** Keeps the visible months inside min and max. */
  function fit(month: Date) {
    let first = startOfMonth(month);
    if (highest && monthsBetween(first, highest) < months - 1) first = addMonths(startOfMonth(highest), 1 - months);
    if (lowest && first < startOfMonth(lowest)) first = startOfMonth(lowest);
    return first;
  }
  const [view, setView] = useControllable<Date | undefined>(
    props.month, props.defaultMonth ?? (from ? fit(from) : undefined), next => { if (next) props.onMonthChange?.(next); }
  );
  const leading = view ? startOfMonth(view) : today ? fit(today) : null;
  const visible = leading ? Array.from({ length: months }, (_, index) => addMonths(leading, index)) : [];
  const shows = (day: Date) => {
    const offset = leading ? monthsBetween(leading, day) : -1;
    return offset >= 0 && offset < months;
  };

  const [direction, setDirection] = useState(1);
  const [cursor, setCursor] = useState<Date | null>(null);
  const [pointed, setPointed] = useState<Date | null>(null);
  const [moved, setMoved] = useState(false);
  const chase = useRef(false);

  function go(month: Date) {
    const next = startOfMonth(month);
    if (!leading || sameDay(next, leading)) return;
    setDirection(next > leading ? 1 : -1);
    setMoved(true);
    setView(next);
  }

  // A value set from outside (a preset, a reset) brings its month into view.
  const anchor = from ? toKey(from) : "";
  const known = useRef(anchor);
  useEffect(() => {
    if (known.current === anchor) return;
    known.current = anchor;
    setCursor(null);
    if (from && !shows(from) && !(to && shows(to))) go(fit(from));
  }, [anchor]);

  const blocked = (day: Date) =>
    disabled || (!!lowest && day < lowest) || (!!highest && day > highest) || !!disabledDates?.(day);

  // The one day Tab reaches: where the keyboard was, else the selection, else today, else the first open day in view.
  const candidates = [cursor, from, to, today].filter((day): day is Date => !!day && shows(day) && !blocked(day));
  let stop = candidates[0];
  if (!stop && leading) {
    const end = addMonths(leading, months);
    for (let day = leading; day < end; day = addDays(day, 1)) if (!blocked(day)) { stop = day; break; }
    stop ??= leading;
  }
  const stopKey = stop ? toKey(stop) : "";

  useEffect(() => {
    if (!chase.current) return;
    chase.current = false;
    const cells = root.current?.querySelectorAll<HTMLElement>(`[data-day="${stopKey}"]:not([data-outside])`) ?? [];
    Array.from(cells).find(cell => !cell.closest("[inert]"))?.focus({ preventScroll: true });
  });

  function travel(target: Date) {
    chase.current = true;
    setCursor(target);
    if (!leading || shows(target)) return;
    go(target < leading ? target : addMonths(startOfMonth(target), 1 - months));
  }

  /** Walks from a day in one direction until it finds an open one. */
  function open(day: Date, step: number, limit = 400): Date | null {
    for (let count = 0; count < limit; count++, day = addDays(day, step)) {
      if ((step < 0 && lowest && day < lowest) || (step > 0 && highest && day > highest)) return null;
      if (!blocked(day)) return day;
    }
    return null;
  }

  function keys(event: KeyboardEvent, day: Date) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const weekday = (day.getDay() - weekStartsOn + 7) % 7;
    let target: Date | null = null;
    const page = (count: number) => {
      let next = addMonths(day, count);
      if (lowest && next < lowest) next = lowest;
      if (highest && next > highest) next = highest;
      return open(next, Math.sign(count)) ?? open(next, -Math.sign(count));
    };
    switch (event.key) {
      case "ArrowLeft": target = open(addDays(day, -1), -1); break;
      case "ArrowRight": target = open(addDays(day, 1), 1); break;
      case "ArrowUp": target = open(addDays(day, -7), -7); break;
      case "ArrowDown": target = open(addDays(day, 7), 7); break;
      case "Home": target = open(addDays(day, -weekday), 1, 7); break;
      case "End": target = open(addDays(day, 6 - weekday), -1, 7); break;
      case "PageUp": target = page(event.shiftKey ? -12 : -1); break;
      case "PageDown": target = page(event.shiftKey ? 12 : 1); break;
      default: return;
    }
    event.preventDefault();
    if (target && !sameDay(target, day)) travel(target);
  }

  const spans = props.mode !== "range" || !!props.spanBlocked || !disabledDates;
  /** The last open day on the way from the first pick. Null while nothing stands in the way. */
  const fence = useMemo(() => {
    if (spans || !from || to) return null;
    const walk = (step: number) => {
      for (let day = addDays(from, step), count = 0; count < 750; count++, day = addDays(day, step)) if (blocked(day)) return addDays(day, -step);
      return null;
    };
    return { low: walk(-1), high: walk(1) };
  }, [spans, from?.getTime(), to?.getTime(), disabledDates, lowest?.getTime(), highest?.getTime()]);
  const beyond = (day: Date) => !!fence && ((!!fence.low && day < fence.low) || (!!fence.high && day > fence.high));

  function pick(day: Date) {
    setCursor(day);
    if (!range) {
      known.current = toKey(day);
      setValue(day);
      if (!shows(day)) { chase.current = true; go(day); }
      return;
    }
    // Past a blocked day the first pick cannot be reached any more, so the range starts over there.
    const next: CalendarRange = from && !to && !beyond(day)
      ? day < from ? { start: day, end: from } : { start: from, end: day }
      : { start: day, end: null };
    known.current = toKey(next.start);
    setPointed(null);
    setValue(next);
  }

  const aim = range && from && !to ? pointed ?? cursor : null;
  const reach = aim && beyond(aim) ? from : aim;
  const low = reach && from && reach < from ? reach : from;
  const high = to ?? (reach && from && reach > from ? reach : from);
  function mark(day: Date): ReturnType<PaneProps["mark"]> {
    if (!range) { const chosen = sameDay(day, from); return { disc: chosen, chosen }; }
    if (!low || !high || day < startOfDay(low) || day > startOfDay(high)) return { disc: false, chosen: false, far: beyond(day) };
    const first = sameDay(day, low), last = sameDay(day, high);
    return {
      band: first && last ? "single" : first ? "start" : last ? "end" : "middle",
      disc: sameDay(day, from) || sameDay(day, to),
      chosen: !!to || sameDay(day, from)
    };
  }

  const text = useMemo(() => {
    const sunday = new Date(2023, 0, 1);
    const short = new Intl.DateTimeFormat(locale, { weekday: "short" }), long = new Intl.DateTimeFormat(locale, { weekday: "long" });
    return {
      title: new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }),
      day: new Intl.DateTimeFormat(locale, { weekday: "long", year: "numeric", month: "long", day: "numeric" }),
      weekdays: Array.from({ length: 7 }, (_, index) => {
        const day = addDays(sunday, index + weekStartsOn);
        return { short: short.format(day).slice(0, 3), long: long.format(day) };
      })
    };
  }, [locale, weekStartsOn]);

  const canBack = !!leading && (!lowest || leading > startOfMonth(lowest));
  const canForward = !!leading && (!highest || monthsBetween(leading, highest) > months - 1);
  const rows = range ? Math.max(5, ...visible.map(month => weeksOf(month, weekStartsOn).rows)) : 6;
  const step = (count: number, name: string, allowed: boolean) => (
    <Button variant="ghost" size="sm" iconOnly aria-label={name} aria-disabled={!allowed || undefined} className={css.step}
      onClick={() => { if (allowed && leading) { setCursor(null); go(addMonths(leading, count)); } }}>
      <HugeiconsIcon icon={count < 0 ? ArrowLeft01Icon : ArrowRight01Icon} {...glyph} />
    </Button>
  );

  return (
    <div ref={root} role="group" aria-label={label} aria-disabled={disabled || undefined}
      className={cx(css.root, className)} data-months={months} data-range={range || undefined}
      style={{ "--count": months, "--rows": rows } as CSSProperties}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setPointed(null); }}>
      <div className={css.header}>
        <div className={css.titles}>
          {(visible.length ? visible : Array.from({ length: months }, () => null)).map((month, index) => (
            <span key={index} className={css.title} aria-hidden="true">
              <AnimatePresence initial={false} custom={direction}>
                {month && (
                  <motion.span key={toKey(month)} custom={direction}
                    variants={{
                      enter: (way: number) => ({ y: reduced ? 0 : way * 10, opacity: 0 }),
                      rest: { y: 0, opacity: 1 },
                      leave: (way: number) => ({ y: reduced ? 0 : way * -10, opacity: 0 })
                    }}
                    initial={moved ? "enter" : false} animate="rest" exit="leave" transition={{ duration: reduced ? 0 : .22, ease: [.22, 1, .36, 1] }}>
                    {text.title.format(month)}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
          ))}
        </div>
        <div className={css.controls}>
          {/* The server does not know the reader's date: the button keeps its place, unseen, until the browser does. */}
          {showToday && (
            <Button variant="ghost" size="sm" className={cx(css.today, !today && css.later)}
              disabled={!today || (!!lowest && today < lowest) || (!!highest && today > highest)}
              onClick={() => { if (!today) return; setCursor(today); if (!shows(today)) go(fit(today)); if (!range && !blocked(today)) pick(today); }}>
              Today
            </Button>
          )}
          {step(-1, "Previous month", canBack)}
          {step(1, "Next month", canForward)}
        </div>
      </div>
      <VisuallyHidden role="status">
        {moved ? visible.map(month => text.title.format(month)).join(", ") : ""}
      </VisuallyHidden>
      <div className={css.viewport} aria-busy={!leading || undefined}>
        {/* Only the browser knows the month. The weekdays are the same in every one. */}
        {!leading && (
          <div className={css.pane} aria-hidden="true">
            {Array.from({ length: months }, (_, index) => <div key={index} className={css.grid}><div className={css.week}>{text.weekdays.map(day => <span key={day.long} className={css.weekday}>{day.short}</span>)}</div></div>)}
          </div>
        )}
        <AnimatePresence initial={false} custom={direction}>
          {leading && (
            <motion.div key={toKey(leading)} className={css.slide} custom={direction}
              variants={{
                enter: (way: number) => reduced ? { opacity: 0 } : { x: `${way * 100}%` },
                rest: { x: "0%", opacity: 1 },
                leave: (way: number) => reduced ? { opacity: 0 } : { x: `${way * -100}%` }
              }}
              // The first month appears in place (today is only known after hydration); only a real month change slides.
              initial={moved ? "enter" : false} animate="rest" exit="leave" transition={reduced ? { duration: 0 } : springs.settle}>
              <Pane months={visible} weekStartsOn={weekStartsOn} range={range} today={today} stop={stopKey} autoFocus={autoFocus}
                blocked={blocked} span={low && high ? [startOfDay(low), startOfDay(high)] : null} mark={mark} name={text.day} title={text.title} weekdays={text.weekdays}
                onPick={pick} onPoint={setPointed} onKey={keys}
                onFocusDay={day => { if (!shows(day)) return; setPointed(null); if (!sameDay(day, cursor)) setCursor(day); }} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default Calendar;
