/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { bandPath, clamp, density, extent, formatNumber, linear, mix, niceTicks, quantile, silverman, smoothPath, withUnit } from "./chartMath";
import { chart, ChartMessage, ChartTable, seriesColor, toneStyle, useMorph, useScrub, useWidth, type Shapes } from "./chartParts";
import { ChartTooltip } from "./ChartTooltip";
import { cx, useControllable, VisuallyHidden } from "./core";
import css from "./Ridgeline.module.css";

export type RidgelineSeries = { id: string; label: string; /** Raw observations. The ridge is their smoothed distribution. */ values: readonly number[] };

export type RidgelineProps = {
  /** One ridge per series, top to bottom. */
  series: readonly RidgelineSeries[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  /** Range of the axis. Fix it to keep the axis still across datasets. */
  domain?: readonly [number, number];
  /** How far the tallest ridge rises into the rows above, in rows. */
  overlap?: number;
  rowHeight?: number;
  /** Smoothing in value units. Chosen per series by default. */
  bandwidth?: number;
  /** Shades each ridge by its median, with a scale under the axis. */
  tint?: boolean;
  /** The lifted ridge. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  emptyLabel?: string;
  className?: string;
};

const samples = 96, foot = 26;
// The outline never drops under 3:1 against the surface, so the fill carries most of the scale.
const outlines = [74, 80, 87, 94, 100], fills = [12, 19, 26, 34, 42];
const tinted = (percent: number) => `color-mix(in oklab, ${seriesColor(0)} ${percent}%, var(--uf-surface))`;

export function Ridgeline({
  series, label, unit = "", formatValue = value => formatNumber(value), domain, overlap = 2.2, rowHeight = 32, bandwidth, tint = true,
  active, defaultActive = null, onActiveChange, categoryLabel = "Group", emptyLabel = "No data yet", className
}: RidgelineProps) {
  const plot = useRef<HTMLDivElement>(null);
  const width = useWidth(plot);
  const seen = useInView(plot, { once: true, amount: .25 });
  const [lifted, setLifted] = useControllable<string | null>(active, defaultActive, onActiveChange);
  const [cursor, setCursor] = useState<number | null>(null);

  const [low, high] = [domain?.[0], domain?.[1]];
  const model = useMemo(() => {
    const rows = series.filter(item => item.values.length).map(item => {
      const sorted = [...item.values].sort((a, b) => a - b);
      return { ...item, sorted, smooth: bandwidth ?? silverman(sorted), q1: quantile(sorted, .25), median: quantile(sorted, .5), q3: quantile(sorted, .75) };
    });
    const [least, most] = extent(rows.flatMap(row => [row.sorted[0] - row.smooth * 2, row.sorted[row.sorted.length - 1] + row.smooth * 2]));
    const range: [number, number] = [low ?? least, high ?? most];
    return { rows, range, curves: rows.map(row => density(row.values, range, row.smooth, samples)) };
  }, [series, low, high, bandwidth]);
  const { rows, range, curves } = model;

  const longest = Math.max(0, ...rows.map(row => row.label.length));
  const gutter = Math.min(longest * 7 + 16, width * .32), inner = Math.max(0, width - gutter);
  const head = rowHeight * overlap, height = head + rows.length * rowHeight - rowHeight + 2;
  const x = linear(range, [gutter, width]);
  const base = (index: number) => head + index * rowHeight;

  const target: Shapes = { "~peak": [Math.max(1e-9, ...curves.flat())] };
  rows.forEach((row, i) => { target[row.id] = curves[i]; });
  const morph = useMorph(target, { ready: seen, duration: .7, enter: (key, goal) => key === "~peak" ? goal : goal.map(() => 0) });
  const rise = (value: number) => (value / morph["~peak"][0]) * head;

  const [lightest, darkest] = extent(rows.map(row => row.median));
  const stepOf = (median: number) => darkest === lightest ? 4 : clamp(Math.round(((median - lightest) / (darkest - lightest)) * 4), 0, 4);
  const colours = (median: number) => {
    const step = tint ? stepOf(median) : 4;
    return toneStyle(tinted(outlines[step]), { "--fill": tinted(tint ? fills[step] : 30) } as CSSProperties);
  };

  const ticks = niceTicks(range[0], range[1], clamp(Math.floor(inner / 56), 3, 8)).filter(tick => tick >= range[0] && tick <= range[1]);
  const xs = Array.from({ length: samples }, (_, i) => gutter + (i / (samples - 1)) * inner);
  const now = rows.findIndex(row => row.id === lifted), row = rows[now];

  /** Height of a row's curve at a pixel position. */
  function heightAt(index: number, px: number) {
    const at = clamp(((px - gutter) / Math.max(1, inner)) * (samples - 1), 0, samples - 1), whole = Math.min(samples - 2, Math.floor(at)), curve = morph[rows[index].id];
    return rise(mix(curve[whole], curve[whole + 1], at - whole));
  }
  const valueAt = (px: number) => range[0] + (clamp(px - gutter, 0, inner) / Math.max(1, inner)) * (range[1] - range[0]);

  const scrub = useScrub((px, py) => {
    if (!rows.length || !inner) return;
    // The front ridge under the pointer wins, because it is the one that can be seen there.
    let hit = -1;
    for (let i = rows.length - 1; i >= 0 && hit < 0; i--) if (py <= base(i) + 1 && py >= base(i) - Math.max(heightAt(i, px), px < gutter ? rowHeight : 5)) hit = i;
    if (hit < 0) hit = clamp(Math.ceil((py - head) / rowHeight), 0, rows.length - 1);
    if (rows[hit].id !== lifted) setLifted(rows[hit].id);
    setCursor(px < gutter ? null : valueAt(px));
  }, () => { setLifted(null); setCursor(null); });

  function keys(event: KeyboardEvent) {
    if (!rows.length) return;
    const up = { ArrowUp: -1, ArrowDown: 1 }[event.key], side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (up) setLifted(rows[now < 0 ? 0 : clamp(now + up, 0, rows.length - 1)].id);
    else if (side) {
      const current = row ?? rows[0], step = ticks.length > 1 ? (ticks[1] - ticks[0]) / 5 : (range[1] - range[0]) / 20;
      if (!row) setLifted(current.id);
      setCursor(clamp((cursor ?? current.median) + side * step, range[0], range[1]));
    } else if (event.key === "Home") setLifted(rows[0].id);
    else if (event.key === "End") setLifted(rows[rows.length - 1].id);
    else if (event.key === "Escape" && lifted) { setLifted(null); setCursor(null); }
    else return;
    event.preventDefault();
  }

  const read = (value: number) => withUnit(formatValue(value), unit);
  const below = row && cursor !== null ? row.sorted.filter(value => value <= cursor).length / row.sorted.length : null;
  const note = below === null ? row && `${row.values.length} observations` : `${Math.round(below * 100)}% at or below ${read(cursor!)}`;
  const shape = (index: number) => morph[rows[index].id].map((value, i) => ({ x: xs[i], y: base(index) - rise(value) }));

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label}>
      <div
        ref={plot} className={chart.plot} style={{ height: rows.length ? height + foot : 160 }}
        {...(rows.length ? {
          role: "group", tabIndex: 0, "aria-roledescription": "chart",
          "aria-label": `${label}. Up and down arrows move between groups, left and right along the values.`,
          onKeyDown: keys, onBlur: () => { setLifted(null); setCursor(null); }, ...scrub,
          onFocus: event => { if (event.currentTarget.matches(":focus-visible") && !lifted) setLifted(rows[0].id); }
        } satisfies React.HTMLAttributes<HTMLDivElement> : {})}
      >
        {width > 0 && rows.length > 0 && (
          <svg className={chart.svg} width={width} height={height + foot} aria-hidden="true">
            {ticks.map(tick => (
              <g key={tick}>
                <line className={chart.grid} x1={x(tick)} x2={x(tick)} y1={rowHeight * .5} y2={height} />
                <text className={chart.axis} x={Math.min(x(tick), width - 14)} y={height + 18} textAnchor="middle">{formatValue(tick)}</text>
              </g>
            ))}
            {rows.map((item, i) => {
              const points = shape(i), on = item.id === lifted;
              return (
                <g key={item.id} className={css.ridge} data-dim={(row && !on) || undefined} data-on={on || undefined} style={colours(item.median)}>
                  <path className={css.fill} d={bandPath(points, [{ x: xs[0], y: base(i) }, { x: xs[samples - 1], y: base(i) }])} />
                  <path className={css.line} d={smoothPath(points)} />
                </g>
              );
            })}
            {row && (() => {
              // The lifted ridge is drawn again on top, so it can rise clear of its neighbours.
              const points = shape(now), left = x(row.q1), right = x(row.q3), floor = base(now), edge = (px: number) => ({ x: px, y: floor - heightAt(now, px) });
              const middle = [edge(left), ...points.filter(point => point.x > left && point.x < right), edge(right)];
              return (
                <g key={row.id} className={css.lens} style={colours(row.median)}>
                  <path className={css.lensFill} d={bandPath(points, [{ x: xs[0], y: floor }, { x: xs[samples - 1], y: floor }])} />
                  <path className={css.middle} d={bandPath(middle, [{ x: left, y: floor }, { x: right, y: floor }], false)} />
                  <line className={css.median} x1={x(row.median)} x2={x(row.median)} y1={floor} y2={edge(x(row.median)).y} />
                  <path className={css.lensLine} d={smoothPath(points)} />
                </g>
              );
            })()}
            {row && cursor !== null && <line className={chart.cursor} x1={x(cursor)} x2={x(cursor)} y1={rowHeight * .5} y2={height} />}
          </svg>
        )}
        {width > 0 && rows.map((item, i) => (
          <span key={item.id} className={css.name} data-on={item.id === lifted || undefined} style={{ top: base(i) - 19, width: gutter - 10 }} aria-hidden="true">{item.label}</span>
        ))}
        {!rows.length && <ChartMessage>{emptyLabel}</ChartMessage>}
        <ChartTooltip
          open={Boolean(row)} placement="above" x={row ? x(cursor ?? row.median) : 0} y={row ? base(now) - rise(Math.max(...morph[row.id])) - 6 : 0} title={row?.label}
          rows={row ? [
            { key: "median", label: "Median", value: read(row.median), strong: true },
            { key: "half", label: "Middle half", value: `${formatValue(row.q1)} to ${read(row.q3)}` },
            { key: "range", label: "Range", value: `${formatValue(row.sorted[0])} to ${read(row.sorted[row.sorted.length - 1])}` }
          ] : []}
          note={note}
        />
      </div>
      {tint && rows.length > 1 && darkest > lightest && (
        <div className={css.scale} aria-hidden="true">
          <span>Median</span><span>{read(lightest)}</span>
          <span className={css.steps}>{fills.map(fill => <span key={fill} className={css.step} style={toneStyle(tinted(fill))} />)}</span>
          <span>{read(darkest)}</span>
        </div>
      )}
      <VisuallyHidden role="status">
        {row && `${row.label}, median ${read(row.median)}, middle half ${read(row.q1)} to ${read(row.q3)}, ${note}`}
      </VisuallyHidden>
      <ChartTable
        caption={label} head={[categoryLabel, "Median", "Lower quartile", "Upper quartile", "Lowest", "Highest", "Count"]}
        rows={rows.map(item => ({ key: item.id, cells: [item.label, read(item.median), read(item.q1), read(item.q3), read(item.sorted[0]), read(item.sorted[item.sorted.length - 1]), item.values.length] }))}
      />
    </figure>
  );
}

export default Ridgeline;
