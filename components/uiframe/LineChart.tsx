/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { clamp, extent, formatCompact, formatNumber, linear, niceTicks, smoothPath, straightPath, thinLabels, withUnit, type Point } from "./chartMath";
import {
  chart, ChartLegend, ChartMessage, ChartTable, readKey, Reveal, seriesColor, toneStyle, useMorph, useScrub, useWidth, type Shapes
} from "./chartParts";
import { ChartTooltip } from "./ChartTooltip";
import { cx, useControllable, VisuallyHidden } from "./core";
import css from "./LineChart.module.css";

export type LineChartDatum = {
  key: string;
  /** Full name of the point, such as "Tue, Sep 1". */
  label: string;
  /** Text under the axis. Leave it out for points that need none; the chart thins the rest to fit. */
  axisLabel?: string;
  /** Series key to number. A missing value leaves a gap in the line. */
  values: Readonly<Record<string, number | null | undefined>>;
};

export type LineChartSeries = {
  key: string;
  label: string;
  /** A tone name or any CSS colour. Defaults to the kit's series order. */
  color?: string;
  /** For a comparison, such as the previous period or a target. */
  dashed?: boolean;
  /** Quiet fill under the line. Defaults to on for the first series. */
  area?: boolean;
};

export type LineChartProps = {
  data: readonly LineChartDatum[];
  series: readonly LineChartSeries[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  /** Plot height in pixels. The width follows the container. */
  height?: number;
  formatValue?: (value: number, series: LineChartSeries) => string;
  formatTick?: (value: number) => string;
  hiddenSeries?: string[];
  defaultHiddenSeries?: string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** Follows the crosshair, with null when it leaves. Drive a headline from it. */
  onActiveChange?: (index: number | null, datum: LineChartDatum | null) => void;
  /** Dims the lines while the next range loads, or shows a placeholder when there is nothing yet. */
  loading?: boolean;
  emptyLabel?: string;
  /** Series toggles above the plot. Defaults to on with more than one series. */
  legend?: boolean;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  curve?: "smooth" | "linear";
  /** "zero" keeps zero on the axis; "fit" uses the range of the data, for values that never come near zero. */
  baseline?: "zero" | "fit";
  className?: string;
};

const gutter = 44, foot = 26;

export function LineChart({
  data, series, label, unit = "", height = 220, formatValue = value => formatNumber(value), formatTick = formatCompact,
  hiddenSeries, defaultHiddenSeries = [], onHiddenSeriesChange, onActiveChange, loading = false, emptyLabel = "No data for this range",
  legend = series.length > 1, categoryLabel = "Date", curve = "smooth", baseline = "zero", className
}: LineChartProps) {
  const plot = useRef<HTMLDivElement>(null);
  const width = useWidth(plot);
  const seen = useInView(plot, { once: true, amount: .3 });
  const [hidden, setHidden] = useControllable(hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange);
  const [active, setActive] = useState<number | null>(null);
  const [pointerY, setPointerY] = useState(0);
  const count = data.length, last = count - 1;
  const at = active === null || active > last || loading ? null : active;
  const inner = Math.max(0, width - gutter);
  const lines = series.map((item, i) => ({ ...item, tone: seriesColor(i, item.color), fill: item.area ?? i === 0, off: hidden.includes(item.key) }));
  const visible = lines.filter(item => !item.off);

  const [least, most] = extent(visible.flatMap(item => data.map(datum => datum.values[item.key] ?? NaN)));
  const ticks = visible.length ? niceTicks(baseline === "zero" ? Math.min(0, least) : least, baseline === "zero" ? Math.max(0, most) : most, 4) : [0, 1];
  const target: Shapes = { "~scale": [ticks[0], ticks[ticks.length - 1]] };
  for (const item of lines) {
    // A gap keeps the previous height, so the points around it have somewhere to travel from. It is never drawn.
    let carry = data.find(datum => datum.values[item.key] != null)?.values[item.key] ?? 0;
    target[item.key] = data.map(datum => (carry = datum.values[item.key] ?? carry));
  }
  const morph = useMorph(target);
  const x = linear([0, Math.max(1, last)], count > 1 ? [0, inner] : [inner / 2, inner / 2]);
  const y = linear([morph["~scale"][0], morph["~scale"][1]], [height, 6]);
  const draw = curve === "smooth" ? smoothPath : straightPath;

  /** Stretches of points without a gap between them. */
  function runs(key: string): Point[][] {
    const out: Point[][] = [];
    let open = false;
    data.forEach((datum, i) => {
      if (datum.values[key] == null) { open = false; return; }
      const point = { x: x(i), y: y(morph[key][i]) };
      if (open) out[out.length - 1].push(point); else out.push([point]);
      open = true;
    });
    return out;
  }

  function move(next: number | null) {
    if (next === active) return;
    setActive(next);
    onActiveChange?.(next, next === null ? null : data[next]);
  }
  const scrub = useScrub((px, py) => { if (count && !loading) { setPointerY(py); move(clamp(Math.round((px / Math.max(1, inner)) * last), 0, last)); } }, () => move(null));
  function keys(event: KeyboardEvent) {
    const next = readKey(event.key, at, count);
    if (next === undefined || loading) return;
    event.preventDefault();
    setPointerY(height / 2);
    move(next);
  }

  const labels = data.map((datum, i) => ({ key: datum.key, text: datum.axisLabel, at: x(i) })).filter(item => item.text);
  // Keep a regular cadence when clamping the final label would only drop its neighbour.
  let names = thinLabels(labels, inner, 12);
  for (let step = 2; names.length < labels.length && step <= labels.length; step++) {
    const spaced = labels.filter((_, i) => (labels.length - 1 - i) % step === 0);
    names = thinLabels(spaced, inner, 12);
    if (names.length === spaced.length) break;
  }

  const read = (item: LineChartSeries, datum: LineChartDatum) => {
    const value = datum.values[item.key];
    return value == null ? "No data" : withUnit(formatValue(value, item), unit);
  };
  const spoken = (index: number) => [data[index].label, ...visible.map(item => `${item.label} ${read(item, data[index])}`)].join(", ");

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label} aria-busy={loading || undefined}>
      {legend && (
        <ChartLegend
          items={lines.map(item => ({ key: item.key, label: item.label, color: item.tone, dashed: item.dashed, hidden: item.off }))}
          onToggle={key => setHidden(hidden.includes(key) ? hidden.filter(other => other !== key) : [...hidden, key])}
        />
      )}
      <div
        ref={plot} className={chart.plot} style={{ height: height + foot }} data-reading={at !== null || undefined}
        {...(count ? {
          role: "slider", tabIndex: 0, "aria-label": `${label} by ${categoryLabel.toLowerCase()}`,
          "aria-valuemin": 0, "aria-valuemax": last, "aria-valuenow": at ?? last, "aria-valuetext": spoken(at ?? last),
          onKeyDown: keys, onBlur: () => move(null), ...scrub
        } : {})}
      >
        {width > 0 && count > 0 && (
          <svg className={chart.svg} width={width} height={height + foot} aria-hidden="true">
            {ticks.map(tick => (
              <g key={tick}>
                <line className={tick === ticks[0] ? chart.base : chart.grid} x1={0} x2={inner} y1={y(tick)} y2={y(tick)} />
                {visible.length > 0 && <text className={chart.axis} x={inner + 10} y={y(tick)} dy=".34em">{formatTick(tick)}</text>}
              </g>
            ))}
            {at !== null && visible.length > 0 && <line className={chart.cursor} x1={x(at)} x2={x(at)} y1={0} y2={height} />}
            <g className={css.lines} data-loading={loading || undefined}>
              <Reveal seen={seen} width={inner} height={height}>
                {lines.slice().reverse().map(item => (
                  <g key={item.key} className={css.series} data-off={item.off || undefined} style={toneStyle(item.tone)}>
                    {runs(item.key).map((points, i) => (
                      <g key={i}>
                        {item.fill && points.length > 1 && (
                          <path className={css.area} d={`${draw(points)}L${points[points.length - 1].x} ${height}L${points[0].x} ${height}Z`} />
                        )}
                        <path className={css.line} data-dashed={item.dashed || undefined} d={points.length > 1 ? draw(points) : `M${points[0].x} ${points[0].y}h.01`} />
                      </g>
                    ))}
                  </g>
                ))}
              </Reveal>
            </g>
            {at !== null && visible.map(item => data[at].values[item.key] != null && (
              <circle key={item.key} className={chart.dot} style={toneStyle(item.tone)} cx={x(at)} cy={y(morph[item.key][at])} r={4.5} />
            ))}
            {names.map(name => <text key={name.key} className={chart.axis} x={name.x} y={height + 18} textAnchor="middle">{name.text}</text>)}
          </svg>
        )}
        {!count && loading && <span className={css.bone} />}
        {!count && !loading && <ChartMessage>{emptyLabel}</ChartMessage>}
        {count > 0 && !visible.length && <ChartMessage>Every series is hidden</ChartMessage>}
        <ChartTooltip
          open={at !== null && visible.length > 0} x={at === null ? 0 : x(at)} y={Math.min(pointerY, height - 20)} title={at === null ? null : data[at].label}
          rows={at === null ? [] : visible.map(item => ({ key: item.key, label: item.label, value: read(item, data[at]), color: item.tone, dashed: item.dashed }))}
        />
      </div>
      <VisuallyHidden role="status">{loading ? `Loading ${label}` : ""}</VisuallyHidden>
      <ChartTable
        caption={label} head={[categoryLabel, ...series.map(item => item.label)]}
        rows={data.map(datum => ({ key: datum.key, cells: [datum.label, ...series.map(item => read(item, datum))] }))}
      />
    </figure>
  );
}

export default LineChart;
