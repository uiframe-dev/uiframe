/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { clamp, extent, formatNumber, linear, spreadLabels } from "./chartMath";
import { chart, ChartMessage, ChartTable, Reveal, useMorph, useScrub, useWidth, type Shapes } from "./chartParts";
import { ChartTooltip } from "./ChartTooltip";
import { cx, useControllable, VisuallyHidden } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./SlopeChart.module.css";

export type SlopeChartItem = { key: string; label: string; start: number; end: number };

export type SlopeChartProps = {
  /** Three to ten items read best. Keys keep the lines stable when the data changes. */
  data: readonly SlopeChartItem[];
  /** What is measured. Names the chart. */
  label: string;
  /** Column headings, such as "Q1" and "Q2". */
  startLabel: string;
  endLabel: string;
  formatValue?: (value: number) => string;
  /** The change in the tooltip, such as "+1.5 pts". */
  formatChange?: (change: number, item: SlopeChartItem) => string;
  /** Plot height in pixels. Defaults to 44 per item. */
  height?: number;
  /** The item the story is about, drawn in the accent. */
  highlightKey?: string | null;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Rank movement beside each end value. */
  ranks?: boolean;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  emptyLabel?: string;
  className?: string;
};

export function SlopeChart({
  data, label, startLabel, endLabel, formatValue = value => formatNumber(value), formatChange,
  height = Math.max(160, data.length * 44), highlightKey = null, activeKey, onActiveChange, ranks = true, categoryLabel = "Item", emptyLabel = "No data", className
}: SlopeChartProps) {
  const plot = useRef<HTMLDivElement>(null);
  const width = useWidth(plot);
  const seen = useInView(plot, { once: true, amount: .3 });
  const [active, setActive] = useControllable<string | null>(activeKey, null, onActiveChange);
  const [pointerX, setPointerX] = useState<number | null>(null);
  const narrow = width < 460;

  const byStart = [...data].sort((a, b) => b.start - a.start), byEnd = [...data].sort((a, b) => b.end - a.end);
  const move = (item: SlopeChartItem) => byStart.indexOf(item) - byEnd.indexOf(item);

  // Columns are as wide as their text needs, and the names give way first on a phone.
  const valueSize = Math.max(...data.flatMap(item => [formatValue(item.start), formatValue(item.end)]).map(text => text.length), 2) * (narrow ? 6.8 : 7.4);
  const nameSize = Math.max(...data.map(item => item.label.length), 4) * (narrow ? 6.4 : 7);
  const right = valueSize + (ranks ? (narrow ? 28 : 36) : 0) + 18;
  const left = Math.min(nameSize + valueSize + 34, Math.max(valueSize + 60, (width - right) * (narrow ? .67 : .42)));
  const x0 = left, x1 = Math.max(left + 40, width - right);

  const [low, high] = extent(data.flatMap(item => [item.start, item.end]));
  const target: Shapes = { "~scale": [low, high === low ? low + 1 : high] };
  const goal = linear([target["~scale"][0], target["~scale"][1]], [height - 14, 14]);
  const starts = spreadLabels(data.map(item => goal(item.start)), 22, 10, height - 10);
  const ends = spreadLabels(data.map(item => goal(item.end)), 22, 10, height - 10);
  data.forEach((item, i) => { target[item.key] = [item.start, item.end, starts[i], ends[i]]; });
  const morph = useMorph(target);
  const y = linear([morph["~scale"][0], morph["~scale"][1]], [height - 14, 14]);

  const at = data.find(item => item.key === active);
  const change = (item: SlopeChartItem) => {
    const difference = item.end - item.start;
    return formatChange ? formatChange(difference, item) : (difference > 0 ? "+" : "") + formatValue(difference);
  };
  const rankText = (item: SlopeChartItem) => {
    const steps = move(item), place = `#${byEnd.indexOf(item) + 1} of ${data.length}`;
    return steps ? `${place}, ${steps > 0 ? "up" : "down"} ${Math.abs(steps)}` : `${place}, no change`;
  };

  const scrub = useScrub((px, py) => {
    if (!data.length) return;
    const t = clamp((px - x0) / (x1 - x0), 0, 1);
    const distance = (item: SlopeChartItem, i: number) =>
      px < x0 ? Math.abs(py - starts[i]) : px > x1 ? Math.abs(py - ends[i]) : Math.abs(py - (goal(item.start) + (goal(item.end) - goal(item.start)) * t));
    const best = data.map((item, i) => ({ key: item.key, off: distance(item, i) })).sort((a, b) => a.off - b.off)[0];
    setPointerX(clamp(px, x0, x1));
    if (best.key !== active) setActive(best.key);
  }, () => setActive(null));

  function keys(event: KeyboardEvent) {
    const now = byEnd.findIndex(item => item.key === active);
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    let next: string | null;
    if (step) next = byEnd[now < 0 ? 0 : clamp(now + step, 0, byEnd.length - 1)].key;
    else if (event.key === "Home") next = byEnd[0].key;
    else if (event.key === "End") next = byEnd[byEnd.length - 1].key;
    else if (event.key === "Escape" && active) next = null;
    else return;
    event.preventDefault();
    setPointerX(null);
    setActive(next);
  }

  const tipX = pointerX ?? (x0 + x1) / 2;
  /** Top of the item under the tooltip. On a steep line in a narrow plot that is an end and its value, not the point being read. */
  function topOf(item: SlopeChartItem) {
    const longest = Math.max(item.label.length, rankText(item).length, ...[startLabel + formatValue(item.start), endLabel + formatValue(item.end), "Change" + change(item)].map(text => text.length + 3));
    const wide = Math.min(clamp(longest * 6.8 + 26, 124, 248), width), from = clamp(tipX - wide / 2, 0, width - wide), to = from + wide;
    const line = (px: number) => goal(item.start) + (goal(item.end) - goal(item.start)) * clamp((px - x0) / (x1 - x0), 0, 1), i = data.indexOf(item);
    return Math.min(line(from), line(to), from < x0 + 6 ? starts[i] : height, to > x1 - 6 ? ends[i] : height);
  }
  // The item being read is drawn last, so its line crosses over the others.
  const weight = (item: SlopeChartItem) => item.key === active ? 2 : item.key === highlightKey ? 1 : 0;
  const state = (item: SlopeChartItem) => ({
    "data-accent": (at ? item.key === active : item.key === highlightKey) || undefined, "data-dim": (at && item.key !== active) || undefined
  });

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label}>
      {data.length > 0 ? (
        <div
          ref={plot} className={cx(chart.plot, css.stage)} data-narrow={narrow || undefined} style={{ height: height + 28 }} role="group" tabIndex={0} aria-roledescription="chart"
          aria-label={`${label}, ${startLabel} to ${endLabel}. Use the arrow keys to read each item.`}
          onKeyDown={keys} onBlur={() => setActive(null)} {...scrub}
          onFocus={event => { if (event.currentTarget.matches(":focus-visible") && !active) { setPointerX(null); setActive(byEnd[0].key); } }}
        >
          {width > 0 && (
            <div className={css.inner} aria-hidden="true">
              <span className={css.head} style={{ right: width - x0 }}>{startLabel}</span>
              <span className={css.head} style={{ left: x1 }}>{endLabel}</span>
              <svg className={cx(chart.svg, css.svg)} width={width} height={height}>
                <line className={chart.base} x1={x0} x2={x0} y1={0} y2={height} />
                <line className={chart.base} x1={x1} x2={x1} y1={0} y2={height} />
                <Reveal seen={seen} width={width} height={height}>
                  {[...data].sort((a, b) => weight(a) - weight(b)).map(item => {
                    const [start, end, startAt, endAt] = morph[item.key];
                    return (
                      <g key={item.key} className={css.item} {...state(item)}>
                        <path className={css.leader} d={`M${x0 - 5} ${y(start)}L${x0 - 13} ${startAt}M${x1 + 5} ${y(end)}L${x1 + 13} ${endAt}`} />
                        <line className={css.line} x1={x0} y1={y(start)} x2={x1} y2={y(end)} />
                        <circle className={css.dot} cx={x0} cy={y(start)} r={4.5} />
                        <circle className={css.dot} cx={x1} cy={y(end)} r={4.5} />
                      </g>
                    );
                  })}
                </Reveal>
              </svg>
              {data.map(item => {
                const [, , startAt, endAt] = morph[item.key], steps = move(item);
                return (
                  <div key={item.key} className={css.labels} {...state(item)}>
                    <span className={css.start} style={{ top: startAt, width: x0 - 17 }}>
                      <span className={css.name}>{item.label}</span><span className={css.value}><CountdownDigits value={formatValue(item.start)} /></span>
                    </span>
                    <span className={css.end} style={{ top: endAt, left: x1 + 17 }}>
                      <span className={css.value}><CountdownDigits value={formatValue(item.end)} /></span>
                      {ranks && steps !== 0 && (
                        <span className={css.rank}>
                          <svg width="8" height="8" viewBox="0 0 8 8"><path d={steps > 0 ? "M4 1.2 7.2 6.6H.8Z" : "M4 6.8.8 1.4h6.4Z"} /></svg><CountdownDigits value={String(Math.abs(steps))} />
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <ChartTooltip
            open={Boolean(at)} x={tipX} y={at ? topOf(at) + 28 : 0} placement="above" title={at?.label}
            rows={at ? [
              { key: "start", label: startLabel, value: formatValue(at.start) }, { key: "end", label: endLabel, value: formatValue(at.end) },
              { key: "change", label: "Change", value: change(at) }
            ] : []}
            note={at && ranks ? rankText(at) : null}
          />
        </div>
      ) : <div className={css.empty}><ChartMessage>{emptyLabel}</ChartMessage></div>}
      <VisuallyHidden role="status">
        {at && `${at.label}, ${startLabel} ${formatValue(at.start)}, ${endLabel} ${formatValue(at.end)}, change ${change(at)}, ${rankText(at)}`}
      </VisuallyHidden>
      <ChartTable
        caption={label} head={[categoryLabel, startLabel, endLabel, "Change", "Rank"]}
        rows={byEnd.map(item => ({ key: item.key, cells: [item.label, formatValue(item.start), formatValue(item.end), change(item), rankText(item)] }))}
      />
    </figure>
  );
}

export default SlopeChart;
