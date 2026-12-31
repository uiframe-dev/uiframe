/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useRef, useState, type KeyboardEvent } from "react";
import { apportion, clamp, formatNumber, formatShare, sum, withUnit } from "./chartMath";
import { chart, ChartMessage, ChartTable, seriesColor, toneStyle, useScrub, useWidth } from "./chartParts";
import { ChartTooltip } from "./ChartTooltip";
import { cx, useControllable, VisuallyHidden } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./WaffleChart.module.css";

export type WaffleChartDatum = { key: string; label: string; value: number; /** A tone name or any CSS colour. */ color?: string };

export type WaffleChartProps = {
  /** Categories in fill order, from the bottom left corner, column by column. */
  data: readonly WaffleChartDatum[];
  /** What the whole is. Names the chart. */
  label: string;
  /** Unit after raw values. Shares are always percentages. */
  unit?: string;
  formatValue?: (value: number) => string;
  rows?: number;
  columns?: number;
  /** The pinned category. The other cells step back while one is pinned. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  legend?: boolean;
  /** Decimal places for shares. */
  decimals?: number;
  emptyLabel?: string;
  className?: string;
};

/** Which category each square belongs to and which slot it sits in. Squares outlive data changes. */
type Square = { slot: number; key: string };

function arrange(keys: string[], before: readonly Square[]): Square[] {
  // Squares already standing in the right group stay put; the rest take the open slots, own group first.
  const next: Square[] = before.map(square => ({ ...square }));
  const settled = new Set<number>(), taken = new Set<number>();
  next.forEach((square, i) => { if (keys[square.slot] === square.key) { settled.add(i); taken.add(square.slot); } });
  const open = keys.map((_, slot) => slot).filter(slot => !taken.has(slot));
  const moving = next.map((_, i) => i).filter(i => !settled.has(i));
  const left: number[] = [];
  for (const i of moving) {
    const own = open.findIndex(slot => keys[slot] === next[i].key);
    if (own < 0) { left.push(i); continue; }
    next[i] = { slot: open[own], key: next[i].key };
    open.splice(own, 1);
  }
  left.forEach((i, n) => { next[i] = { slot: open[n], key: keys[open[n]] }; });
  return next;
}

export function WaffleChart({
  data, label, unit = "", formatValue = value => formatNumber(value), rows = 10, columns = 10, activeKey, defaultActiveKey = null,
  onActiveChange, legend = true, decimals = 0, emptyLabel = "No data", className
}: WaffleChartProps) {
  const grid = useRef<HTMLDivElement>(null);
  const width = useWidth(grid);
  const seen = useInView(grid, { once: true, amount: .3 });
  const [pinned, setPinned] = useControllable<string | null>(activeKey, defaultActiveKey, onActiveChange);
  const [preview, setPreview] = useState<string | null>(null);
  const [cursor, setCursor] = useState<number | null>(null);

  const cells = rows * columns;
  const values = data.map(item => Math.max(0, item.value)), total = sum(values);
  const counts = apportion(values, cells);
  const slots = data.flatMap((item, i) => new Array<string>(counts[i]).fill(item.key));
  const signature = slots.join("|");
  const [layout, setLayout] = useState(() => ({ signature, squares: slots.map((key, slot) => ({ slot, key })) as Square[] }));
  let squares = layout.squares;
  if (layout.signature !== signature) {
    squares = layout.squares.length === slots.length ? arrange(slots, layout.squares) : slots.map((key, slot) => ({ slot, key }));
    setLayout({ signature, squares });
  }

  // Each category also has its own shape, so the groups read without colour.
  const shapes = new Map(data.map((item, i) => [item.key, i % 5]));
  const tones = new Map(data.map((item, i) => [item.key, seriesColor(i, item.color)]));
  const step = width / columns, gap = Math.max(2, step * .16), size = Math.round(step - gap);
  const place = (slot: number) => ({ column: Math.floor(slot / rows), row: rows - 1 - (slot % rows) });

  const at = cursor === null || cursor >= slots.length ? null : cursor;
  const reading = at === null ? undefined : data.find(item => item.key === slots[at]);
  const focusKey = reading?.key ?? preview ?? pinned;
  const read = (item: WaffleChartDatum) => withUnit(formatValue(item.value), unit);
  const share = (item: WaffleChartDatum) => formatShare(total ? Math.max(0, item.value) / total : 0, decimals);

  const scrub = useScrub((px, py) => {
    if (!slots.length || !step) return;
    const column = clamp(Math.floor(px / step), 0, columns - 1), row = clamp(Math.floor(py / step), 0, rows - 1);
    setCursor(column * rows + (rows - 1 - row));
  }, () => setCursor(null));

  function keys(event: KeyboardEvent) {
    if (!slots.length) return;
    const now = at ?? 0, move = { ArrowUp: 1, ArrowDown: -1, ArrowRight: rows, ArrowLeft: -rows }[event.key];
    let next: number | null = null;
    if (move !== undefined) {
      const sideways = Math.abs(move) === rows && rows > 1;
      const target = now + move;
      next = at === null ? 0 : target < 0 || target >= slots.length || (!sideways && Math.floor(target / rows) !== Math.floor(now / rows)) ? now : target;
    } else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = slots.length - 1;
    else if (event.key === "PageDown" || event.key === "PageUp") {
      const present = data.filter((_, i) => counts[i]), group = present.findIndex(item => item.key === slots[now]);
      next = slots.indexOf(present[clamp(group + (event.key === "PageDown" ? 1 : -1), 0, present.length - 1)].key);
    } else if (event.key !== "Escape" || at === null) return;
    event.preventDefault();
    setCursor(next);
  }

  const cell = at === null ? null : place(at);

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label}>
      {total > 0 ? (
        <div className={css.body} data-legend={legend || undefined}>
          <div
            ref={grid} className={cx(chart.plot, css.grid)} style={{ aspectRatio: `${columns} / ${rows}` }} role="group" tabIndex={0} aria-roledescription="chart"
            aria-label={`${label}. ${cells} cells. Arrow keys move between cells, Page Up and Page Down between categories.`}
            data-seen={seen || undefined} onKeyDown={keys} onBlur={() => setCursor(null)} {...scrub}
            onFocus={event => { if (event.currentTarget.matches(":focus-visible") && at === null) setCursor(0); }}
          >
            {width > 0 && squares.map((square, i) => {
              const { column, row } = place(square.slot);
              return (
                <span
                  key={i} className={css.cell} aria-hidden="true" data-shape={shapes.get(square.key)} data-dim={(focusKey !== null && square.key !== focusKey) || undefined} data-cursor={square.slot === at || undefined}
                  style={toneStyle(tones.get(square.key) ?? seriesColor(4), {
                    width: size, height: size, translate: `${Math.round(column * step + gap / 2)}px ${Math.round(row * step + gap / 2)}px`, "--wait": Math.round((column + (rows - row)) * 12) + "ms"
                  } as React.CSSProperties)}
                />
              );
            })}
            <ChartTooltip
              open={Boolean(reading)} placement="above" x={cell ? (cell.column + .5) * step : 0} y={cell ? cell.row * step : 0}
              rows={reading ? [{ key: reading.key, label: reading.label, value: share(reading), color: tones.get(reading.key), strong: true }] : []} note={reading && read(reading)}
            />
          </div>
          {legend && (
            <ul className={css.legend} aria-label="Categories">
              {data.map(item => (
                <li key={item.key}>
                  <button
                    type="button" className={css.row} style={toneStyle(tones.get(item.key)!)} aria-pressed={item.key === pinned} data-on={item.key === focusKey || undefined}
                    aria-label={`${item.label}, ${share(item)}, ${read(item)}`}
                    onClick={() => setPinned(item.key === pinned ? null : item.key)}
                    onPointerEnter={event => { if (event.pointerType === "mouse") setPreview(item.key); }} onPointerLeave={() => setPreview(null)}
                    onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setPreview(item.key); }} onBlur={() => setPreview(null)}
                  >
                    <span className={css.mark} data-shape={shapes.get(item.key)} />
                    <span className={css.name}>{item.label}</span>
                    <span className={css.share}><CountdownDigits value={share(item)} /></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : <div className={css.empty} ref={grid}><ChartMessage>{emptyLabel}</ChartMessage></div>}
      <VisuallyHidden role="status">{reading && `${reading.label}, ${share(reading)}, ${read(reading)}`}</VisuallyHidden>
      <ChartTable
        caption={label} head={["Category", "Value", "Share", "Cells"]}
        rows={data.map((item, i) => ({ key: item.key, cells: [item.label, read(item), share(item), counts[i]] }))}
      />
    </figure>
  );
}

export default WaffleChart;
