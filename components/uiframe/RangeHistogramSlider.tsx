/* UIFrame. MIT licence. */
"use client";

import { useMemo, type KeyboardEvent } from "react";
import { cx, useControllable } from "./core";
import { Slider, sliderMath, type SliderRange, type SliderRangeProps } from "./Slider";
import css from "./RangeHistogramSlider.module.css";

export type RangeHistogramSliderProps = Pick<
  SliderRangeProps, "label" | "value" | "defaultValue" | "onChange" | "onCommit" | "step" | "format" | "thumbLabels" | "name" | "disabled" | "className"
> & {
  /** Every value the filter applies to, unfiltered. The bars count them. */
  data: readonly number[];
  /** Default to the smallest and largest value in the data. */
  min?: number;
  max?: number;
  /** Number of bars. */
  bins?: number;
  /** A thumb let go near the edge of a bar settles on it, so the range does not cut a bar in two. */
  snapToBins?: boolean;
  /** Closest the thumbs may sit, in steps. */
  minGap?: number;
};

/** Counts values into equal bars from min to max. The last bar includes max itself. */
export function rangeHistogramCounts(data: readonly number[], min: number, max: number, bins: number): number[] {
  const counts = Array.from({ length: bins }, () => 0);
  const size = (max - min) / bins || 1;
  for (const value of data) {
    if (value >= min && value <= max) counts[Math.min(bins - 1, Math.floor((value - min) / size))] += 1;
  }
  return counts;
}

export function RangeHistogramSlider({
  data, min: lowest, max: highest, bins = 30, snapToBins = true, minGap = 1, step = 1, className,
  value, defaultValue, onChange, onCommit, ...rest
}: RangeHistogramSliderProps) {
  const [min, max] = useMemo<SliderRange>(() => {
    let low = Infinity, high = -Infinity;
    for (const value of data) { low = Math.min(low, value); high = Math.max(high, value); }
    const from = lowest ?? (data.length ? Math.floor(low / step) * step : 0);
    const to = highest ?? (data.length ? Math.ceil(high / step) * step : from + 1);
    return [from, to > from ? to : from + step];
  }, [data, lowest, highest, step]);
  const counts = useMemo(() => rangeHistogramCounts(data, min, max, bins), [data, min, max, bins]);
  const tallest = Math.max(1, ...counts);
  const width = (max - min) / bins;
  const [range, setRange] = useControllable<readonly [number, number]>(
    value, defaultValue ?? [min, max], onChange as ((next: readonly [number, number]) => void) | undefined
  );

  /** Page keys and Shift with an arrow go to the next bar edge that way. The slider owns every other key. */
  function edgeKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (rest.disabled || event.ctrlKey || event.metaKey || event.altKey) return;
    const arrow = event.shiftKey ? event.key : "";
    const way = event.key === "PageUp" || arrow === "ArrowRight" || arrow === "ArrowUp" ? 1
      : event.key === "PageDown" || arrow === "ArrowLeft" || arrow === "ArrowDown" ? -1 : 0;
    const thumb = (event.target as Element).closest<HTMLElement>('[role="slider"]')?.dataset.thumb;
    if (!way || !thumb) return;
    event.preventDefault();
    event.stopPropagation();
    const from = sliderMath.clamp(range[0], min, max), to = sliderMath.clamp(range[1], min, max);
    const now = thumb === "0" ? from : to;
    const edges = Array.from({ length: bins + 1 }, (_, index) => sliderMath.snap(min + index * width, min, max, step));
    const edge = way > 0 ? edges.find(at => at > now) ?? max : edges.findLast(at => at < now) ?? min;
    const next: SliderRange = thumb === "0"
      ? [sliderMath.clamp(edge, min, Math.max(min, to - minGap * step)), to]
      : [from, sliderMath.clamp(edge, Math.min(max, from + minGap * step), max)];
    if (next[0] === from && next[1] === to) return;
    setRange(next);
    onCommit?.(next);
  }

  // SVG paths in a 100 by 100 box, stretched to the track. Any value above zero keeps a visible sliver.
  const shape = useMemo(() => {
    const slot = 100 / bins, space = Math.min(slot * .22, .6);
    return counts.map((count, index) => {
      if (!count) return "";
      const height = Math.max(3, (count / tallest) * 100), left = index * slot + space / 2;
      return `M${left.toFixed(3)} 100V${(100 - height).toFixed(2)}h${(slot - space).toFixed(3)}V100Z`;
    }).join("");
  }, [counts, tallest, bins]);

  return (
    <div className={css.keys} onKeyDownCapture={edgeKeys}>
      <Slider {...rest} range min={min} max={max} step={step} minGap={minGap} value={range} onChange={setRange} onCommit={onCommit}
        className={cx(css.root, className)}
        settle={value => {
          const edge = min + Math.round((value - min) / width) * width;
          return snapToBins && Math.abs(edge - value) <= width * .3 ? edge : value;
        }}
        above={({ from, to, held }) => (
          <div className={css.chart} aria-hidden="true">
            <svg className={css.bars} viewBox="0 0 100 100" preserveAspectRatio="none"><path d={shape} /></svg>
            <div className={css.lit} style={{ clipPath: `inset(0 ${(1 - to) * 100}% 0 ${from * 100}%)` }} data-held={held !== null || undefined}>
              <svg className={css.bars} viewBox="0 0 100 100" preserveAspectRatio="none"><path d={shape} /></svg>
            </div>
            <span className={css.guide} data-on={held === 0 || undefined} style={{ left: `${from * 100}%` }} />
            <span className={css.guide} data-on={held === 1 || undefined} style={{ left: `${to * 100}%` }} />
          </div>
        )} />
    </div>
  );
}

export default RangeHistogramSlider;
