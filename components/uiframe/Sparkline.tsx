/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { clamp, extent, formatNumber, linear, smoothPath } from "./chartMath";
import { chart, readKey, Reveal, seriesColor, toneStyle, useMorph, useScrub, useWidth, type ChartTone } from "./chartParts";
import { cx } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./Sparkline.module.css";

export type SparklineProps = {
  /** Points in order, oldest first. */
  data: readonly number[];
  /** What is measured. Names the chart. */
  label: string;
  /** Headline at rest. While reading, it shows the point under the cursor. Defaults to the latest point. */
  value?: string;
  /** Short aside at rest, such as "+4.1%". */
  change?: string;
  tone?: ChartTone;
  /** Plot height in pixels. The width follows the container. */
  height?: number;
  /** One label per point, such as a date. Shown and announced while reading. */
  labels?: readonly string[];
  formatValue?: (value: number, index: number) => string;
  /** Quiet fill under the line. */
  area?: boolean;
  /** Pointer and keyboard reading. Turn it off in dense tables to save tab stops. */
  interactive?: boolean;
  /** Hides the headline row and leaves only the line, for table cells. */
  bare?: boolean;
  className?: string;
};

export function Sparkline({
  data, label, value, change, tone = "accent", height = 52, labels, formatValue = number => formatNumber(number),
  area = true, interactive = true, bare = false, className
}: SparklineProps) {
  const plot = useRef<HTMLDivElement>(null);
  const width = useWidth(plot);
  const seen = useInView(plot, { once: true, amount: .4 });
  const [active, setActive] = useState<number | null>(null);
  const count = data.length, last = count - 1;
  const at = active === null || active > last ? null : active;

  const [low, high] = extent(data);
  const morph = useMorph({ line: data, scale: [low, high] });
  const pad = 5;
  const x = linear([0, Math.max(1, last)], [pad, width - pad]);
  const y = linear([morph.scale[0], morph.scale[1]], [height - pad, pad]);
  const points = morph.line.map((point, i) => ({ x: x(i), y: y(point) }));
  const line = smoothPath(points);
  const mark = count ? points[at ?? last] : null;

  const scrub = useScrub(px => setActive(clamp(Math.round((px - pad) / (width - pad * 2) * last), 0, last)), () => setActive(null));
  function keys(event: KeyboardEvent) {
    const next = readKey(event.key, at, count);
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  }

  const read = (index: number) => formatValue(data[index], index);
  const headline = at !== null ? read(at) : value ?? (count ? read(last) : "–");
  const aside = at !== null ? labels?.[at] : change;
  const summary = count
    ? `${label}: ${count} points, latest ${read(last)}, lowest ${formatValue(low, data.indexOf(low))}, highest ${formatValue(high, data.indexOf(high))}`
    : `${label}: no data`;

  return (
    <figure className={cx(css.root, className)} aria-label={summary} style={toneStyle(seriesColor(0, tone))}>
      {!bare && (
        <figcaption className={css.caption} aria-hidden="true">
          <span className={css.label}>{label}</span>
          <span className={css.value}><CountdownDigits value={headline} /></span>
          {aside && <span className={css.aside} data-reading={at !== null || undefined}>{aside}</span>}
        </figcaption>
      )}
      <div
        ref={plot}
        className={cx(chart.plot, css.plot)}
        style={{ height }}
        data-reading={at !== null || undefined}
        {...(interactive && count > 1 ? {
          role: "slider", tabIndex: 0, "aria-label": label, "aria-valuemin": 0, "aria-valuemax": last, "aria-valuenow": at ?? last,
          "aria-valuetext": [labels?.[at ?? last], read(at ?? last)].filter(Boolean).join(", "),
          onKeyDown: keys, onBlur: () => setActive(null), ...scrub
        } : {})}
      >
        {width > 0 && count > 1 && (
          <svg className={chart.svg} width={width} height={height} aria-hidden="true">
            <Reveal seen={seen} width={width} height={height}>
              {area && <path className={css.area} d={`${line}L${x(last)} ${height}L${x(0)} ${height}Z`} />}
              <path className={css.line} d={line} />
              {at !== null && <path className={css.rest} d={smoothPath(points.slice(at))} />}
            </Reveal>
            {at !== null && mark && <line className={chart.cursor} x1={mark.x} x2={mark.x} y1={0} y2={height} />}
            {mark && <circle className={cx(chart.dot, css.dot)} data-seen={seen || undefined} cx={mark.x} cy={mark.y} r={4} />}
          </svg>
        )}
      </div>
    </figure>
  );
}

export default Sparkline;
