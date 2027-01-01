/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { clamp, DAY, formatNumber, sum } from "./chartMath";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { ChartTooltip } from "./ChartTooltip";
import { cx, glyph, VisuallyHidden, useIsoLayoutEffect } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./ActivityHeatmap.module.css";

export type ActivityHeatmapDay = { /** YYYY-MM-DD */ date: string; count: number };

export type ActivityHeatmapProps = {
  /** One entry per day, oldest first. Missing days count as zero. */
  days: readonly ActivityHeatmapDay[];
  /** Accessible name of the grid, such as "Deploys in 2026". */
  label: string;
  /** Finishes the summary: "1,284 deploys in {period}". */
  period: string;
  unit?: { one: string; other: string };
  /** Upper bounds of levels one to three. Defaults to quarters of the busiest day. */
  thresholds?: readonly [number, number, number];
  weekStartsOn?: 0 | 1;
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
  /** Controls beside the summary, such as a range switch. */
  actions?: ReactNode;
  locale?: string;
  className?: string;
};

const parse = (date: string) => Math.round(Date.parse(date + "T00:00:00Z") / DAY);
const iso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

export function ActivityHeatmap({
  days, label, period, unit = { one: "contribution", other: "contributions" }, thresholds, weekStartsOn = 0,
  selectedDate = null, onSelectDate, actions, locale = "en-US", className
}: ActivityHeatmapProps) {
  const root = useRef<HTMLDivElement>(null), scroller = useRef<HTMLDivElement>(null), grid = useRef<HTMLDivElement>(null);
  const seen = useInView(root, { once: true, amount: .3 });
  const [open, setOpen] = useState<number | null>(null);
  const [stop, setStop] = useState<number | null>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0 });
  const [level, setLevel] = useState<number | null>(null);

  const model = useMemo(() => {
    const counts = new Map(days.map(day => [parse(day.date), Math.max(0, day.count)]));
    const all = [...counts.keys()], first = Math.min(...all), last = Math.max(...all);
    if (!all.length) return { counts, first: 0, last: -1, start: 0, weeks: 0, months: [], bounds: [1, 2, 3], total: 0 };
    // Day 0 of the epoch was a Thursday.
    const weekday = (day: number) => (day + 4 - weekStartsOn + 7) % 7;
    const start = first - weekday(first), weeks = Math.floor((last - start) / 7) + 1;
    const month = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
    const months: { week: number; text: string }[] = [];
    let before = -1;
    for (let week = 0; week < weeks; week++) {
      const date = new Date(Math.max(first, start + week * 7) * DAY), now = date.getUTCMonth();
      if (now === before) continue;
      before = now;
      // A month that only peeks into the first weeks gives its place to the next one.
      if (months.length && week - months[months.length - 1].week < 3) months.pop();
      if (week < weeks - 1) months.push({ week, text: month.format(date) });
    }
    const most = Math.max(1, ...counts.values());
    return { counts, first, last, start, weeks, months, bounds: thresholds ?? [most / 4, most / 2, most * .75], total: sum([...counts.values()]) };
  }, [days, weekStartsOn, thresholds, locale]);
  const { counts, first, last, start, weeks, months, bounds, total } = model;

  const levelOf = (count: number) => count <= 0 ? 0 : 1 + bounds.filter(bound => count > bound).length;
  const noun = (count: number) => `${formatNumber(count, {}, locale)} ${count === 1 ? unit.one : unit.other}`;
  const full = new Intl.DateTimeFormat(locale, { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const names = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const row = (index: number) => names.format(new Date((index + weekStartsOn + 3) * DAY));

  // The newest weeks matter most, so a grid wider than its container starts at its right end.
  useIsoLayoutEffect(() => { const node = scroller.current; if (node) { node.dataset.ready = ""; node.scrollLeft = node.scrollWidth; } }, [first, last]);

  const selected = selectedDate ? parse(selectedDate) : null;
  const inRange = (day: number | null) => day !== null && day >= first && day <= last;
  const home = inRange(stop) ? stop! : inRange(selected) ? selected! : last;

  function point(day: number | null) {
    const cell = day === null ? null : grid.current?.querySelector<HTMLElement>(`[data-day="${day}"]`);
    if (!cell || !root.current) { setOpen(null); return; }
    const box = cell.getBoundingClientRect(), frame = root.current.getBoundingClientRect();
    setSpot({ x: box.left - frame.left + box.width / 2, y: box.top - frame.top });
    setOpen(day);
  }
  const dayOf = (target: EventTarget) => { const cell = (target as HTMLElement).closest<HTMLElement>("[data-day]"); return cell ? Number(cell.dataset.day) : null; };

  /** The day closest to a tap, so the gaps and the edges of a small square count too. */
  function dayNear(event: MouseEvent) {
    const box = grid.current!.getBoundingClientRect();
    const week = clamp(Math.floor((event.clientX - box.left) / (box.width / weeks)), 0, weeks - 1), weekday = clamp(Math.floor((event.clientY - box.top) / (box.height / 7)), 0, 6);
    return clamp(start + week * 7 + weekday, first, last);
  }
  /** The stepper under the grid, for fingers. It keeps the day it reads in view. */
  function stepTo(day: number) {
    const cell = grid.current?.querySelector<HTMLElement>(`[data-day="${day}"]`), view = scroller.current;
    setStop(day);
    setOpen(null);
    if (!cell || !view) return;
    const box = cell.getBoundingClientRect(), frame = view.getBoundingClientRect();
    if (box.left < frame.left + 48) view.scrollLeft -= frame.left + 48 - box.left;
    else if (box.right > frame.right - 16) view.scrollLeft += box.right - frame.right + 16;
  }

  function keys(event: KeyboardEvent) {
    const day = dayOf(event.target);
    if (day === null) return;
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[event.key];
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelectDate?.(iso(day)); return; }
    if (event.key === "Escape") { setOpen(null); return; }
    const next = step ? day + step : event.key === "Home" ? first : event.key === "End" ? last : null;
    if (next === null) return;
    event.preventDefault();
    const target = clamp(next, first, last);
    if (step && target !== next) return;
    setStop(target);
    const cell = grid.current?.querySelector<HTMLElement>(`[data-day="${target}"]`);
    cell?.focus({ preventScroll: true });
    cell?.scrollIntoView({ block: "nearest", inline: "nearest" });
    point(target);
  }

  const inLevel = level === null ? 0 : Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => counts.get(first + i) ?? 0).filter(count => levelOf(count) === level).length;
  const levelText = (index: number) => {
    if (index === 0) return `No ${unit.other}`;
    const from = index === 1 ? 1 : Math.floor(bounds[index - 2]) + 1, to = index === 4 ? null : Math.floor(bounds[index - 1]);
    return to === null ? `${from} or more ${unit.other}` : to <= from ? noun(from) : `${from} to ${to} ${unit.other}`;
  };

  return (
    <div ref={root} className={cx(css.root, className)} style={{ "--weeks": weeks } as CSSProperties}>
      <div className={css.header}>
        <p className={css.summary} role="status"><span className={css.total}><VisuallyHidden>{noun(total)}</VisuallyHidden><CountdownDigits value={noun(total)} /></span> in {period}</p>
        {actions}
      </div>
      <div className={css.scroller} ref={scroller} onScroll={() => setOpen(null)}>
        <div className={css.canvas}>
          <div className={css.weekdays} aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => <span key={i} className={css.weekday}>{(i + weekStartsOn) % 2 ? row(i) : ""}</span>)}
          </div>
          <div className={css.months} aria-hidden="true">
            {months.map(month => <span key={month.week} className={css.month} style={{ gridColumn: month.week + 1 }}>{month.text}</span>)}
          </div>
          <div
            ref={grid} className={css.grid} role="grid" aria-label={label} aria-readonly="true" data-seen={seen || undefined}
            onKeyDown={keys} onPointerLeave={event => { if (event.pointerType === "mouse") setOpen(null); }}
            onPointerOver={event => { if (event.pointerType === "mouse") point(dayOf(event.target)); }}
            onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(null); }}
            onClick={event => { const day = dayOf(event.target) ?? (weeks ? dayNear(event) : null); if (day === null) return; setStop(day); point(day); onSelectDate?.(iso(day)); }}
          >
            {Array.from({ length: 7 }, (_, weekday) => (
              <div key={weekday} role="row" className={css.row}>
                <span role="rowheader" className={css.hidden}>{row(weekday)}</span>
                {Array.from({ length: weeks }, (_, week) => {
                  const day = start + week * 7 + weekday;
                  if (day < first || day > last) return <span key={week} role="gridcell" className={css.blank} aria-hidden="true" />;
                  const count = counts.get(day) ?? 0, now = levelOf(count);
                  return (
                    <span
                      key={week} role="gridcell" className={css.cell} data-day={day} data-read={day === home || undefined} data-level={now} tabIndex={day === home ? 0 : -1}
                      aria-label={`${full.format(day * DAY)}: ${count ? noun(count) : "no " + unit.other}`}
                      aria-selected={onSelectDate ? day === selected : undefined}
                      data-dim={(level !== null && level !== now) || undefined}
                      style={{ "--wait": (week + weekday) * 7 + "ms" } as CSSProperties}
                      onFocus={event => { if (event.currentTarget.matches(":focus-visible")) point(day); }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      {weeks > 0 && (
        <div className={css.reader} role="group" aria-label="Read one day at a time">
          <button type="button" className={css.turn} aria-label="Previous day" aria-disabled={home <= first || undefined} onClick={() => { if (home > first) stepTo(home - 1); }}><HugeiconsIcon {...glyph} icon={ArrowLeft01Icon} /></button>
          <p role="status"><span>{full.format(home * DAY)}</span><span className={css.total}>{noun(counts.get(home) ?? 0)}</span></p>
          <button type="button" className={css.turn} aria-label="Next day" aria-disabled={home >= last || undefined} onClick={() => { if (home < last) stepTo(home + 1); }}><HugeiconsIcon {...glyph} icon={ArrowRight01Icon} /></button>
        </div>
      )}
      <div className={css.foot}>
        <span className={css.caption}>{level === null ? "" : `${levelText(level)}: ${formatNumber(inLevel)} ${inLevel === 1 ? "day" : "days"}`}</span>
        <div className={css.scale} role="group" aria-label="Highlight days by level">
          <span>Less</span>
          <span className={css.steps}>
            {[0, 1, 2, 3, 4].map(index => (
              <button key={index} type="button" className={css.step} data-level={index} aria-pressed={level === index} aria-label={levelText(index)} onClick={() => setLevel(level === index ? null : index)} />
            ))}
          </span>
          <span>More</span>
        </div>
      </div>
      <ChartTooltip open={inRange(open)} placement="above" x={spot.x} y={spot.y}
        title={open !== null && inRange(open) && full.format(open * DAY)} rows={open !== null && inRange(open) ? [{ key: "count", label: noun(counts.get(open) ?? 0), value: "", strong: true }] : []} />
      <VisuallyHidden role="status">{level !== null && `${levelText(level)}, ${inLevel} days highlighted`}</VisuallyHidden>
    </div>
  );
}

export default ActivityHeatmap;
