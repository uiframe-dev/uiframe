/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { clamp, columnPath, extent, formatCompact, formatNumber, linear, niceTicks, sum, withUnit } from "./chartMath";
import { chart, ChartMessage, ChartTable, readKey, seriesColor, toneStyle, useMorph, useScrub, useWidth, type Shapes } from "./chartParts";
import { cx, VisuallyHidden } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./BarChart.module.css";

export type BarChartDatum = {
  /** Stable identity, such as an ISO date. A bar that keeps its key morphs when the range changes. */
  key: string;
  /** Full name, such as "Mon, Sep 14". */
  label: string;
  /** Short name under the bar. */
  axisLabel?: string;
  value: number;
};

export type BarChartProps = {
  data: readonly BarChartDatum[];
  /** What is measured, such as "Active minutes". */
  label: string;
  /** The range on show, under the headline. */
  period?: string;
  /** Unit after each value, such as "min". */
  unit?: string;
  /** Headline label at rest and while a bar is read. */
  averageLabel?: string;
  valueLabel?: string;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  showAverage?: boolean;
  /** The readout above the plot. Without it, name the numbers around the chart. */
  headline?: boolean;
  /** Plot height in pixels. The width follows the container. */
  height?: number;
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  emptyLabel?: string;
  className?: string;
};

const gutter = 44, foot = 26;

export function BarChart({
  data, label, period, unit = "", averageLabel = "Daily average", valueLabel = "Total", categoryLabel = "Day", showAverage = true,
  headline = true, height = 176, formatValue = value => formatNumber(value), formatTick = formatCompact, emptyLabel = "No data for this range", className
}: BarChartProps) {
  const plot = useRef<HTMLDivElement>(null);
  const width = useWidth(plot);
  const seen = useInView(plot, { once: true, amount: .3 });
  const [active, setActive] = useState<number | null>(null);
  const count = data.length;
  const at = active === null || active >= count ? null : active;
  const inner = Math.max(0, width - gutter);

  const values = data.map(item => item.value);
  const average = count ? sum(values) / count : 0;
  const [least, most] = extent(values);
  const ticks = niceTicks(Math.min(0, least), Math.max(0, most), 4);

  // Bars live in fractions of the plot, so a new range glides them to their new slot at any width.
  const target: Shapes = { "~scale": [ticks[0], ticks[ticks.length - 1]], "~mean": [average] };
  data.forEach((item, i) => { target[item.key] = [item.value, (i + .5) / count, 1 / count]; });
  const morph = useMorph(target);
  const y = linear([morph["~scale"][0], morph["~scale"][1]], [height, 0]);
  const slot = inner / Math.max(1, count);
  const meanY = y(morph["~mean"][0]);

  // Thin the labels to one per 36px (more for long ones), counted back from the newest.
  const longest = Math.max(1, ...data.map(item => (item.axisLabel ?? "").length));
  const every = Math.max(1, Math.ceil(Math.max(24, longest * 7 + 10) / Math.max(1, slot)));

  const scrub = useScrub(px => { if (count) setActive(clamp(Math.floor(px / slot), 0, count - 1)); }, () => setActive(null));
  function keys(event: KeyboardEvent) {
    const next = readKey(event.key, at, count, 7);
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  }
  const read = (value: number) => withUnit(formatValue(value), unit);
  const peak = data[values.indexOf(most)], dip = data[values.indexOf(least)];

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label} style={toneStyle(seriesColor(0))}>
      {headline && (
        <figcaption className={css.head} aria-hidden="true">
          <span className={css.kind}>{at === null ? averageLabel : valueLabel}</span>
          <span className={css.value}><CountdownDigits value={count ? formatValue(at === null ? average : values[at]) : "–"} />{unit && <span className={css.unit}>{unit}</span>}</span>
          <span className={css.when}>{at === null ? period ?? "\u00a0" : data[at].label}</span>
        </figcaption>
      )}
      <div
        ref={plot} className={chart.plot} style={{ height: height + foot }}
        data-reading={at !== null || undefined}
        {...(count ? {
          role: "slider", tabIndex: 0, "aria-label": `${label} by ${categoryLabel.toLowerCase()}`,
          "aria-valuemin": 0, "aria-valuemax": count - 1, "aria-valuenow": at ?? count - 1,
          "aria-valuetext": `${data[at ?? count - 1].label}, ${read(values[at ?? count - 1])}`,
          onKeyDown: keys, onBlur: () => setActive(null), ...scrub
        } : {})}
      >
        {width > 0 && count > 0 && (
          <svg className={chart.svg} width={width} height={height + foot} aria-hidden="true">
            {ticks.map(tick => (
              <g key={tick}>
                <line className={tick === 0 ? chart.base : chart.grid} x1={0} x2={inner} y1={y(tick)} y2={y(tick)} />
                {!(showAverage && Math.abs(y(tick) - meanY) < 13) && (
                  <text className={chart.axis} x={inner + 10} y={y(tick)} dy=".34em">{formatTick(tick)}</text>
                )}
              </g>
            ))}
            <g className={css.bars} data-seen={seen || undefined}>
              {data.map((item, i) => {
                const [value, centre, share] = morph[item.key];
                const bar = Math.max(2, Math.min(28, share * inner * .66));
                return (
                  <path
                    key={item.key} className={css.bar} data-active={i === at || undefined} data-down={value < 0 || undefined}
                    style={{ animationDelay: Math.round((i / count) * 260) + "ms" }}
                    d={value === 0 ? "" : columnPath(centre * inner - bar / 2, bar, y(0), y(value), Math.min(6, bar * .35))}
                  />
                );
              })}
            </g>
            {showAverage && (
              <>
                <line className={css.mean} x1={0} x2={inner} y1={meanY} y2={meanY} />
                <text className={cx(chart.axis, css.meanText)} x={inner + 10} y={meanY} dy=".34em">{formatTick(average)}</text>
              </>
            )}
            {data.map((item, i) => (count - 1 - i) % every === 0 && item.axisLabel && (
              <text
                key={item.key} className={cx(chart.axis, css.name)} data-active={i === at || undefined} textAnchor="middle"
                x={clamp((i + .5) * slot, item.axisLabel.length * 3.2, Math.max(0, inner - item.axisLabel.length * 3.2))} y={height + 18}
              >{item.axisLabel}</text>
            ))}
          </svg>
        )}
        {!count && <ChartMessage>{emptyLabel}</ChartMessage>}
      </div>
      {count > 0 && (
        <VisuallyHidden role="status">
          {`${label}${period ? ", " + period : ""}. Average ${read(average)}. Highest ${read(most)} on ${peak.label}. Lowest ${read(least)} on ${dip.label}.`}
        </VisuallyHidden>
      )}
      <ChartTable caption={label} head={[categoryLabel, valueLabel]} rows={data.map(item => ({ key: item.key, cells: [item.label, read(item.value)] }))} />
    </figure>
  );
}

export default BarChart;
