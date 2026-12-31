/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { bandPath, clamp, extent, formatNumber, linear, stackLayers, sum, thinLabels, withUnit, type StackOffset } from "./chartMath";
import {
  chart, ChartLegend, ChartMessage, ChartTable, readKey, seriesColor, toneStyle, useMorph, useScrub, useWidth, type Shapes
} from "./chartParts";
import { ChartTooltip } from "./ChartTooltip";
import { cx, useControllable, VisuallyHidden } from "./core";
import css from "./Streamgraph.module.css";

export type StreamgraphDatum = { key: string; label: string; axisLabel?: string; values: Readonly<Record<string, number | undefined>> };
export type StreamgraphSeries = { key: string; label: string; /** A tone name or any CSS colour. */ color?: string };

export type StreamgraphProps = {
  data: readonly StreamgraphDatum[];
  /** Layers from the middle out: the first runs through the centre, the rest alternate above and below it. */
  series: readonly StreamgraphSeries[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  height?: number;
  /** "wiggle" keeps every layer as level as it can, "silhouette" centres the stack, "zero" stacks from a flat base. */
  offset?: StackOffset;
  formatValue?: (value: number) => string;
  hiddenSeries?: string[];
  defaultHiddenSeries?: string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  onActiveChange?: (index: number | null, seriesKey: string | null) => void;
  legend?: boolean;
  /** Names each layer at its widest stretch, where the text fits. */
  directLabels?: boolean;
  categoryLabel?: string;
  emptyLabel?: string;
  className?: string;
};

const foot = 26;

export function Streamgraph({
  data, series, label, unit = "", height = 260, offset = "wiggle", formatValue = value => formatNumber(value),
  hiddenSeries, defaultHiddenSeries = [], onHiddenSeriesChange, onActiveChange, legend = true, directLabels = true,
  categoryLabel = "Date", emptyLabel = "No data for this range", className
}: StreamgraphProps) {
  const plot = useRef<HTMLDivElement>(null);
  const width = useWidth(plot);
  const seen = useInView(plot, { once: true, amount: .3 });
  const [hidden, setHidden] = useControllable(hiddenSeries, defaultHiddenSeries, onHiddenSeriesChange);
  const [reading, setReading] = useState<{ index: number; key: string | null; y: number } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const count = data.length, last = count - 1;
  const at = reading && reading.index <= last ? reading : null;

  // Bottom to top: every second layer goes under the first, the others over it.
  const colored = series.map((item, i) => ({ ...item, tone: seriesColor(i, item.color) }));
  const layers = [...colored.filter((_, i) => i % 2 === 0 && i > 0).reverse(), ...colored.slice(0, 1), ...colored.filter((_, i) => i % 2 === 1)];
  const visible = layers.filter(item => !hidden.includes(item.key));

  const target: Shapes = {};
  for (const item of layers) target[item.key] = data.map(datum => hidden.includes(item.key) ? 0 : Math.max(0, datum.values[item.key] ?? 0));
  const morph = useMorph(target, { duration: .6 });

  const x = linear([0, Math.max(1, last)], [0, width]);
  const lay = (shapes: Shapes) => {
    const bands = stackLayers(layers.map(item => shapes[item.key]), offset);
    const [low, high] = extent(bands.flatMap(band => band.flat()));
    const y = linear([low, high === low ? low + 1 : high], [height - 4, 4]);
    return new Map(layers.map((item, i) => [item.key, bands[i].map(([bottom, top]) => ({ bottom: y(bottom), top: y(top) }))]));
  };
  const bands = lay(morph);
  const settled = lay(target);

  /** Where a layer has the most room for its name. */
  function labelSpot(item: StreamgraphSeries) {
    const band = settled.get(item.key)!, half = item.label.length * 3.4 + 8;
    let best: { x: number; y: number; room: number } | null = null;
    for (let i = 0; i < count; i++) {
      if (x(i) < half || x(i) > width - half) continue;
      let top = -Infinity, bottom = Infinity;
      for (let j = 0; j < count; j++) {
        if (Math.abs(x(j) - x(i)) > half + x(1) - x(0)) continue;
        top = Math.max(top, band[j].top);
        bottom = Math.min(bottom, band[j].bottom);
      }
      if (bottom - top > (best?.room ?? 18)) best = { x: x(i), y: (top + bottom) / 2, room: bottom - top };
    }
    return best;
  }

  function show(next: typeof reading) {
    setReading(next);
    if (next?.index !== at?.index || next?.key !== at?.key) onActiveChange?.(next?.index ?? null, next?.key ?? null);
  }
  const layerAt = (index: number, y: number) => visible.find(item => { const band = settled.get(item.key)![index]; return y >= band.top && y <= band.bottom; })?.key ?? null;
  const scrub = useScrub((px, py) => {
    if (!count || !visible.length) return;
    const index = clamp(Math.round((px / Math.max(1, width)) * last), 0, last);
    show({ index, key: layerAt(index, py), y: clamp(py, 0, height) });
  }, () => show(null));

  function keys(event: KeyboardEvent) {
    if (!visible.length) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      const now = visible.findIndex(item => item.key === at?.key), index = at?.index ?? last;
      const next = visible[now < 0 ? (event.key === "ArrowUp" ? 0 : visible.length - 1) : clamp(now + (event.key === "ArrowUp" ? 1 : -1), 0, visible.length - 1)];
      const band = settled.get(next.key)![index];
      show({ index, key: next.key, y: (band.top + band.bottom) / 2 });
    } else {
      const next = readKey(event.key, at?.index ?? null, count);
      if (next === undefined) return;
      show(next === null ? null : { index: next, key: at?.key ?? null, y: at?.y ?? height / 2 });
    }
    event.preventDefault();
  }

  const isolated = preview && !hidden.includes(preview) ? preview : at?.key ?? null;
  const read = (value: number) => withUnit(formatValue(value), unit);
  const valueAt = (index: number, key: string) => data[index].values[key] ?? 0;
  const totalAt = (index: number) => sum(visible.map(item => valueAt(index, item.key)));
  const names = thinLabels(data.map((datum, i) => ({ key: datum.key, text: datum.axisLabel, at: x(i) })), width);
  const isolatedItem = visible.find(item => item.key === at?.key);

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label}>
      {legend && (
        <ChartLegend
          label="Layers" onPreview={setPreview}
          items={colored.map(item => ({ key: item.key, label: item.label, color: item.tone, block: true, hidden: hidden.includes(item.key) }))}
          onToggle={key => setHidden(hidden.includes(key) ? hidden.filter(other => other !== key) : [...hidden, key])}
        />
      )}
      <div
        ref={plot} className={chart.plot} style={{ height: height + foot }}
        {...(count ? {
          role: "group", tabIndex: 0, "aria-roledescription": "chart",
          "aria-label": `${label}. Left and right arrows move through time, up and down through the layers.`,
          onKeyDown: keys, onBlur: () => show(null), ...scrub,
          onFocus: event => { if (event.currentTarget.matches(":focus-visible") && !at) show({ index: last, key: null, y: height / 2 }); }
        } satisfies React.HTMLAttributes<HTMLDivElement> : {})}
      >
        {width > 0 && count > 1 && (
          <svg className={chart.svg} width={width} height={height + foot} aria-hidden="true">
            {names.map(name => (
              <g key={name.key}>
                <line className={chart.grid} x1={name.x} x2={name.x} y1={0} y2={height} />
                <text className={chart.axis} x={name.x} y={height + 18} textAnchor="middle">{name.text}</text>
              </g>
            ))}
            <g className={css.stream} data-seen={seen || undefined} style={{ transformOrigin: `0 ${height / 2}px` }}>
              {layers.map(item => {
                const band = bands.get(item.key)!;
                return (
                  <path
                    key={item.key} className={css.layer} style={toneStyle(item.tone)}
                    data-on={item.key === isolated || undefined} data-dim={(isolated !== null && item.key !== isolated) || undefined}
                    d={bandPath(band.map((point, i) => ({ x: x(i), y: point.top })), band.map((point, i) => ({ x: x(i), y: point.bottom })))}
                  />
                );
              })}
              {directLabels && visible.map(item => {
                const spot = labelSpot(item);
                return spot && (
                  <text key={item.key + Math.round(spot.x)} className={css.name} x={spot.x} y={spot.y} dy=".35em" textAnchor="middle" data-dim={(isolated !== null && item.key !== isolated) || undefined}>{item.label}</text>
                );
              })}
            </g>
            {at && <line className={chart.cursor} x1={x(at.index)} x2={x(at.index)} y1={0} y2={height} />}
          </svg>
        )}
        {count < 2 && <ChartMessage>{emptyLabel}</ChartMessage>}
        {count > 1 && !visible.length && <ChartMessage>Every layer is hidden</ChartMessage>}
        <ChartTooltip
          open={at !== null && visible.length > 0} x={at ? x(at.index) : 0} y={at?.y ?? 0} title={at && data[at.index].label}
          rows={at ? visible.slice().reverse().map(item => ({ key: item.key, label: item.label, value: read(valueAt(at.index, item.key)), color: item.tone, strong: item.key === at.key })) : []}
          note={at && `Total ${read(totalAt(at.index))}`}
        />
      </div>
      <VisuallyHidden role="status">
        {at && [data[at.index].label, isolatedItem && `${isolatedItem.label} ${read(valueAt(at.index, isolatedItem.key))}`, `total ${read(totalAt(at.index))}`].filter(Boolean).join(", ")}
      </VisuallyHidden>
      <ChartTable
        caption={label} head={[categoryLabel, ...series.map(item => item.label)]}
        rows={data.map((datum, i) => ({ key: datum.key, cells: [datum.label, ...series.map(item => read(valueAt(i, item.key)))] }))}
      />
    </figure>
  );
}

export default Streamgraph;
