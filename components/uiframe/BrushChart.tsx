/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  bandPath, clamp, DAY, dateTicks, extent, formatCompact, formatNumber, linear, nearest, niceTicks, smoothPath, straightPath, sum, thinLabels, withUnit, zoneOffset, type Point
} from "./chartMath";
import { chart, ChartMessage, ChartTable, readKey, Reveal, seriesColor, toneStyle, useMorph, useScrub, useWidth } from "./chartParts";
import { ChartTooltip } from "./ChartTooltip";
import { cx, useControllable, VisuallyHidden } from "./core";
import css from "./BrushChart.module.css";

export type BrushChartDatum = { date: Date | number; value: number };
export type BrushChartEvent = { date: Date | number; label: string; description?: string };
/** Start and end of the window, in epoch milliseconds. */
export type BrushChartRange = [number, number];

/** Every word the chart writes or reads aloud on its own. */
export type BrushChartLabels = {
  date: string; value: string; event: string; day: string; average: string; window: string; start: string; end: string; help: string;
  /** Joins two dates: "Mar 1 to Mar 31". */
  span: (from: string, to: string) => string;
};

export type BrushChartProps = {
  /** Points in ascending time order. Calendar labels follow `timeZone`. */
  data: readonly BrushChartDatum[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  /** Dates in the tooltip, the table and the announcements. */
  formatDate?: (date: Date) => string;
  /** Labels under the axis. `unit` is what one step covers. */
  formatAxisDate?: (date: Date, unit: "day" | "month" | "year") => string;
  /** Language of the default number and date formats, such as "de-DE". */
  locale?: string;
  /** Time zone the days belong to, such as "Europe/Berlin". Fixed by default, so the server and the browser agree. */
  timeZone?: string;
  /** Translations. Anything left out stays in English. */
  labels?: Partial<BrushChartLabels>;
  /** Things that happened, marked on both charts. */
  events?: readonly BrushChartEvent[];
  /** The window. A new value from outside glides there. */
  range?: BrushChartRange;
  defaultRange?: BrushChartRange;
  onRangeChange?: (range: BrushChartRange) => void;
  /** Smallest window in milliseconds. */
  minSpan?: number;
  height?: number;
  overviewHeight?: number;
  emptyLabel?: string;
  className?: string;
};

const gutter = 44, foot = 26, space = 8;
const english: BrushChartLabels = {
  date: "Date", value: "Value", event: "Event", day: "Day", average: "7 point average", window: "Window", start: "Window start", end: "Window end",
  help: "Left and right arrows read the points in view.", span: (from, to) => `${from} to ${to}`
};
function dateFormats(locale: string, timeZone: string) {
  const make = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone });
  return {
    long: make({ weekday: "short", month: "short", day: "numeric", year: "numeric" }),
    day: make({ month: "short", day: "numeric" }), month: make({ month: "short" }), year: make({ year: "numeric" })
  };
}

/** Keeps the lowest and highest point of every pixel column, so spikes survive and paths stay short. */
function thin(points: Point[], width: number): Point[] {
  if (points.length <= width * 2) return points;
  const out: Point[] = [];
  for (let i = 0; i < points.length;) {
    const column = Math.floor(points[i].x);
    let low = points[i], high = points[i];
    for (; i < points.length && Math.floor(points[i].x) === column; i++) {
      if (points[i].y < low.y) low = points[i];
      if (points[i].y > high.y) high = points[i];
    }
    out.push(...(low === high ? [low] : low.x < high.x ? [low, high] : [high, low]));
  }
  return out;
}

type Drag = { mode: "start" | "end" | "pan" | "draw"; origin: number; range: BrushChartRange; moved: boolean };

export function BrushChart({
  data, label, unit = "", locale = "en-US", timeZone = "UTC", labels, formatValue = value => formatNumber(value, {}, locale), formatTick = value => formatCompact(value, locale),
  formatDate, formatAxisDate, events = [], range, defaultRange, onRangeChange, minSpan = 7 * DAY, height = 240, overviewHeight = 52, emptyLabel = "No data yet", className
}: BrushChartProps) {
  const plot = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null);
  const width = useWidth(plot);
  const seen = useInView(plot, { once: true, amount: .3 });
  const id = "uf-brush-" + useId().replace(/\W/g, "");
  const formats = useMemo(() => dateFormats(locale, timeZone), [locale, timeZone]);
  const words = { ...english, ...labels };
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);

  const model = useMemo(() => {
    const times = data.map(point => +point.date), values = data.map(point => point.value);
    // Seven point average with the lowest and highest value around it, for when single days are too dense to draw.
    // The window slides inward at both ends, so the trend is not bent by a shorter average there.
    const near = (list: number[], i: number) => { const start = clamp(i - 3, 0, Math.max(0, list.length - 7)); return list.slice(start, start + 7); };
    const around = values.map((_, i) => near(values, i));
    const average = (list: number[]) => list.map((_, i) => { const window = near(list, i); return sum(window) / window.length; });
    return { times, values, mean: average(values), low: average(around.map(list => Math.min(...list))), high: average(around.map(list => Math.max(...list))) };
  }, [data]);
  const { times, values } = model;
  const count = data.length, usable = count > 1;
  const whole: BrushChartRange = usable ? [times[0], times[count - 1]] : [0, 1];
  const span = whole[1] - whole[0], least = Math.min(minSpan, span);
  const [asked, setRange] = useControllable<BrushChartRange>(range, defaultRange ?? whole, onRangeChange);

  function fitWindow(start: number, end: number): BrushChartRange {
    const size = clamp(end - start, least, span), from = clamp(start, whole[0], whole[1] - size);
    return [from, from + size];
  }
  const now = fitWindow(asked[0], asked[1]);
  const full = now[1] - now[0] >= span - 1;
  const set = (next: BrushChartRange) => { setActive(null); setRange(fitWindow(next[0], next[1])); };

  const inner = Math.max(0, width - gutter);
  const first = nearest(times, now[0]), final = nearest(times, now[1]);
  const [bottom, top] = extent(values.slice(first, final + 1));
  const ticks = niceTicks(Math.min(0, bottom), Math.max(0, top), 4);
  const windowMorph = useMorph({ range: now }, { instant: drag !== null, duration: .5 });
  const scaleMorph = useMorph({ scale: [ticks[0], ticks[ticks.length - 1]] }, { duration: .35 });
  const [from, to] = windowMorph.range as unknown as BrushChartRange;
  const x = linear([from, to], [0, inner]), y = linear(scaleMorph.scale as unknown as [number, number], [height, events.length ? 24 : 8]);

  // One point past each edge keeps the line running off the plot instead of stopping short.
  const a = Math.max(0, nearest(times, from) - 1), b = Math.min(count - 1, nearest(times, to) + 1);
  const trace = (list: readonly number[]) => usable ? list.slice(a, b + 1).map((value, i) => ({ x: x(times[a + i]), y: y(value) })) : [];
  const dense = inner > 0 && (b - a) / inner > .45;
  const raw = thin(trace(values), inner), rawPath = raw.length > inner / 3 ? straightPath(raw) : smoothPath(raw);

  const ox = linear(whole, [0, inner]), oy = linear([Math.min(0, extent(values)[0]), extent(values)[1] || 1], [overviewHeight - 5, 6]);
  const small = useMemo(() => usable && inner ? straightPath(thin(times.map((time, i) => ({ x: ox(time), y: oy(values[i]) })), inner)) : "", [times, values, inner, overviewHeight]);
  const smallArea = small && `${small}L${inner} ${overviewHeight}L0 ${overviewHeight}Z`;
  const left = ox(from), right = ox(to);

  const at = active === null || active < first || active > final ? null : active;
  const scrub = useScrub((px, py) => { if (usable) { setPointerY(py); setActive(clamp(nearest(times, from + (clamp(px, 0, inner) / inner) * (to - from)), first, final)); } }, () => setActive(null));
  function plotKeys(event: KeyboardEvent) {
    const next = readKey(event.key, at === null ? null : at - first, final - first + 1);
    if (next === undefined) return;
    event.preventDefault();
    setPointerY(height / 2);
    setActive(next === null ? null : first + next);
  }

  const timeAt = (event: PointerEvent) => {
    const box = strip.current!.getBoundingClientRect();
    return whole[0] + (clamp(event.clientX - box.left, 0, inner) / Math.max(1, inner)) * span;
  };
  const rawTimeAt = (event: PointerEvent) => whole[0] + ((event.clientX - strip.current!.getBoundingClientRect().left) / Math.max(1, inner)) * span;
  function press(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !usable) return;
    const part = (event.target as HTMLElement).closest<HTMLElement>("[data-part]")?.dataset.part;
    const mode = part === "start" || part === "end" ? part : part === "window" && !full ? "pan" : "draw";
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ mode, origin: rawTimeAt(event), range: now, moved: false });
  }
  function pull(event: PointerEvent) {
    if (!drag) return;
    const time = timeAt(event), shift = rawTimeAt(event) - drag.origin, [start, end] = drag.range;
    if (!drag.moved) {
      if (Math.abs(shift) * inner < span * 3) return;
      setDrag({ ...drag, moved: true });
    }
    if (drag.mode === "pan") set([start + shift, end + shift]);
    else if (drag.mode === "start") set([Math.min(time, end - least), end]);
    else if (drag.mode === "end") set([start, Math.max(time, start + least)]);
    else {
      const from = clamp(drag.origin, whole[0], whole[1]);
      set(time < from ? [Math.min(time, from - least), from] : [from, Math.max(time, from + least)]);
    }
  }
  function release() {
    if (!drag) return;
    setDrag(null);
    // A click on the empty track brings the window there.
    if (!drag.moved && drag.mode === "draw" && !full) set([drag.origin - (now[1] - now[0]) / 2, drag.origin + (now[1] - now[0]) / 2]);
  }

  function windowKeys(event: KeyboardEvent) {
    const [start, end] = now, size = end - start, centre = (start + end) / 2;
    const pan = (amount: number) => set([clamp(start + amount, whole[0], whole[1] - size), clamp(start + amount, whole[0], whole[1] - size) + size]);
    const side = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : 0;
    if (side) pan(side * size * (event.shiftKey ? .5 : .1));
    else if (event.key === "PageUp" || event.key === "PageDown") pan((event.key === "PageUp" ? 1 : -1) * size * .5);
    else if (event.key === "+" || event.key === "=" || event.key === "-") {
      const next = clamp(size * (event.key === "-" ? 1.25 : .8), least, span);
      set([centre - next / 2, centre + next / 2]);
    } else if (event.key === "Home") pan(-span);
    else if (event.key === "End") pan(span);
    else if ((event.key === "Escape" && !full) || event.key === "0") set(whole);
    else return;
    event.preventDefault();
  }
  function edgeKeys(edge: "start" | "end", event: KeyboardEvent) {
    const [start, end] = now, index = edge === "start" ? first : final;
    const side = event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : 0;
    let time: number;
    if (side) time = times[clamp(index + side * (event.shiftKey ? 10 : 1), 0, count - 1)];
    else if (event.key === "Home") time = whole[0];
    else if (event.key === "End") time = whole[1];
    else if ((event.key === "Escape" && !full) || event.key === "0") { event.preventDefault(); event.stopPropagation(); set(whole); return; }
    else return;
    event.preventDefault();
    event.stopPropagation();
    set(edge === "start" ? [Math.min(time, end - least), end] : [start, Math.max(time, start + least)]);
  }

  const calendar = dateTicks(from, to, Math.max(3, Math.floor(inner / 72)), timeZone);
  const names = thinLabels(calendar.ticks.map(time => {
    const date = new Date(time), january = calendar.unit === "month" && new Date(time + zoneOffset(time, timeZone)).getUTCMonth() === 0, unit = january ? "year" : calendar.unit;
    return { key: String(time), text: formatAxisDate ? formatAxisDate(date, unit) : formats[unit].format(date), at: x(time) };
  }), inner, 14);

  const marks = events.map((event, i) => ({ ...event, i, time: +event.date })).filter(event => event.time >= whole[0] && event.time <= whole[1]);
  // A name sits to the right of its dot, or to the left where that is free. It never runs over a neighbouring dot or name.
  let free = 0;
  const inside = marks.filter(event => event.time >= from && event.time <= to).sort((p, q) => p.time - q.time).map((event, i, all) => {
    const px = x(event.time), size = event.label.length * 6.4 + 10, wall = i + 1 < all.length ? x(all[i + 1].time) - 10 : inner;
    const flip = px + size > wall, labelled = !flip || px - size >= free;
    free = labelled && !flip ? px + size + 10 : px + 10;
    return { ...event, px, flip, labelled };
  });
  const read = (value: number) => withUnit(formatValue(value), unit);
  const eventsAt = (index: number) => marks.filter(event => nearest(times, event.time) === index);
  const nearby = at === null ? [] : eventsAt(at);
  const dateText = (time: number) => formatDate ? formatDate(new Date(time)) : formats.long.format(time);

  const held = useRef(now);
  if (!drag) held.current = now;
  const table = useMemo(() => {
    if (!usable) return null;
    const start = nearest(times, held.current[0]), end = nearest(times, held.current[1]);
    return (
      <ChartTable
        caption={`${label}, ${words.span(dateText(times[start]), dateText(times[end]))}`} head={[words.date, words.value, words.event]}
        rows={times.slice(start, end + 1).map((time, i) => ({ key: String(time), cells: [dateText(time), read(values[start + i]), eventsAt(start + i).map(event => event.label).join(", ")] }))}
      />
    );
  }, [held.current[0], held.current[1], model, label, events, unit, locale, timeZone, labels]);

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label} style={toneStyle(seriesColor(0))}>
      <div
        ref={plot} className={chart.plot} style={{ height: usable ? height + foot : height }}
        {...(usable ? {
          role: "group", tabIndex: 0, "aria-roledescription": "chart", "aria-label": `${label}. ${words.help}`,
          onKeyDown: plotKeys, onBlur: () => setActive(null), ...scrub
        } : {})}
      >
        {width > 0 && usable && (
          <svg className={chart.svg} width={width} height={height + foot} aria-hidden="true">
            <clipPath id={id + "p"}><rect x={0} y={0} width={inner} height={height + 1} /></clipPath>
            {ticks.map(tick => (
              <g key={tick}>
                <line className={tick === ticks[0] ? chart.base : chart.grid} x1={0} x2={inner} y1={y(tick)} y2={y(tick)} />
                <text className={chart.axis} x={inner + 10} y={y(tick)} dy=".34em">{formatTick(tick)}</text>
              </g>
            ))}
            {inside.map(event => <line key={event.i} className={css.rule} data-on={nearby.some(other => other.i === event.i) || undefined} x1={event.px} x2={event.px} y1={10} y2={height} />)}
            <g clipPath={`url(#${id}p)`}>
              <Reveal seen={seen} width={inner} height={height}>
                <g className={css.layer} data-off={dense || undefined}>
                  {raw.length > 1 && <path className={css.area} d={`${rawPath}L${raw[raw.length - 1].x} ${height}L${raw[0].x} ${height}Z`} />}
                  <path className={css.line} d={rawPath} />
                </g>
                <g className={css.layer} data-off={!dense || undefined}>
                  <path className={css.band} d={bandPath(trace(model.high), trace(model.low), false)} />
                  <path className={css.line} d={straightPath(trace(model.mean))} />
                </g>
              </Reveal>
            </g>
            {inside.map(event => (
              <g key={event.i} className={css.event}>
                <circle cx={event.px} cy={6} r={4} />
                {event.labelled && <text x={event.px + (event.flip ? -9 : 9)} y={6} dy=".36em" textAnchor={event.flip ? "end" : "start"}>{event.label}</text>}
              </g>
            ))}
            {at !== null && (
              <>
                <line className={chart.cursor} x1={x(times[at])} x2={x(times[at])} y1={0} y2={height} />
                <circle className={chart.dot} cx={x(times[at])} cy={y(values[at])} r={4.5} />
              </>
            )}
            {names.map(name => <text key={name.key} className={chart.axis} x={name.x} y={height + 18} textAnchor="middle">{name.text}</text>)}
          </svg>
        )}
        {!usable && <ChartMessage>{emptyLabel}</ChartMessage>}
        <ChartTooltip
          open={at !== null} x={at === null ? 0 : x(times[at])} y={Math.min(pointerY, height - 20)} title={at === null ? null : dateText(times[at])}
          rows={at === null ? [] : [
            { key: "value", label: dense ? words.day : label, value: read(values[at]), strong: true },
            ...(dense ? [{ key: "mean", label: words.average, value: read(model.mean[at]) }] : []),
            ...nearby.map(event => ({ key: "e" + event.i, label: event.label, value: "", color: "var(--uf-amber)" }))
          ]}
          note={nearby[0]?.description}
        />
      </div>
      {usable && (
        <div
          ref={strip} className={css.strip} style={{ height: overviewHeight, marginRight: gutter, marginTop: space }} data-dragging={drag?.mode}
          onPointerDown={press} onPointerMove={pull} onPointerUp={release} onPointerCancel={() => setDrag(null)} onDoubleClick={() => set(whole)}
        >
          {width > 0 && (
            <>
              <svg className={css.small} width={inner} height={overviewHeight} aria-hidden="true">
                <clipPath id={id + "w"}><rect x={left} y={0} width={Math.max(0, right - left)} height={overviewHeight} /></clipPath>
                <path className={css.smallArea} d={smallArea} /><path className={css.smallLine} d={small} />
                <g clipPath={`url(#${id}w)`} className={css.chosen}>
                  <rect x={0} y={0} width={inner} height={overviewHeight} />
                  <path className={css.smallArea} d={smallArea} /><path className={css.smallLine} d={small} />
                </g>
                {marks.map(event => <circle key={event.i} className={css.smallEvent} cx={clamp(ox(event.time), 4, inner - 4)} cy={6} r={3} />)}
              </svg>
              <div
                className={css.window} data-part="window" data-full={full || undefined} style={{ left, width: Math.max(0, right - left) }} role="slider" tabIndex={0} aria-label={words.window}
                aria-valuemin={0} aria-valuemax={count - 1} aria-valuenow={first} aria-valuetext={words.span(dateText(now[0]), dateText(now[1]))} onKeyDown={windowKeys}
              />
              {(["start", "end"] as const).map(edge => (
                <div
                  key={edge} className={css.handle} data-part={edge} style={{ left: edge === "start" ? left : right }} role="slider" tabIndex={0}
                  aria-label={edge === "start" ? words.start : words.end} aria-valuemin={0} aria-valuemax={count - 1} aria-valuenow={edge === "start" ? first : final}
                  aria-valuetext={dateText(edge === "start" ? now[0] : now[1])} onKeyDown={event => edgeKeys(edge, event)}
                ><span className={css.grip} /></div>
              ))}
            </>
          )}
        </div>
      )}
      <VisuallyHidden role="status">
        {at !== null && [dateText(times[at]), read(values[at]), ...nearby.map(event => event.label)].join(", ")}
      </VisuallyHidden>
      {table}
    </figure>
  );
}

export default BrushChart;
