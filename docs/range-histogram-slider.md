# Range histogram slider

A minimum and maximum filter drawn over the data it filters, so people can see where the values are.

- Name: `range-histogram-slider`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: none beyond React 19
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add range-histogram-slider
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/range-histogram-slider.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { RangeHistogramSlider } from "@/components/uiframe/RangeHistogramSlider";
```

## Props

```ts
type RangeHistogramSliderProps = Pick<
  SliderRangeProps, "label" | "value" | "defaultValue" | "onChange" | "onCommit" | "step" | "format" | "thumbLabels" | "name" | "disabled" | "className"

type SliderRangeProps = SliderShared & {
  range: true;
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onChange?: (value: SliderRange) => void;
  onCommit?: (value: SliderRange) => void;
  /** Closest the two thumbs may sit, in steps. */
  minGap?: number;
  thumbLabels?: readonly [string, string];
};

type SliderShared = {
  label: string;
  /** Hides the row above the track. The label still names the thumbs. */
  hideLabel?: boolean;
  min?: number;
  max?: number;
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Default a tenth of the range. */
  largeStep?: number;
  /** Ticks on the track. Labelled ones print under it and can be pressed. */
  marks?: readonly SliderMark[];
  /** Writes the value in the readout, the bubble and aria-valuetext. */
  format?: (value: number) => string;
  showValue?: boolean;
  /** Content before and after the track, such as an icon. */
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Content over the track that shares its press area, such as a chart. */
  above?: (live: SliderLive) => ReactNode;
  /** Adjusts a value when a drag ends, such as moving it to a nearby edge. */
  settle?: (value: number, thumb: 0 | 1) => number;
  disabled?: boolean;
  /** Submits the value with a form, one field per thumb. */
  name?: string;
  className?: string;
};

type SliderMark = number | { value: number; label?: string };

type SliderLive = { from: number; to: number; held: 0 | 1 | null };

type SliderRange = [number, number];
```

## Example

Runs as it is after `add range-histogram-slider --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { RangeHistogramSlider } from "@/components/uiframe/RangeHistogramSlider";
import type { SliderRange } from "@/components/uiframe/Slider";
import css from "./RangeHistogramSlider.module.css";

// Synthetic order values with two humps: small everyday orders and larger restocks.
const orders = Array.from({ length: 420 }, (_, index) => {
  const wave = (Math.sin(index * 12.9898) * 43758.5453) % 1, other = (Math.sin(index * 78.233) * 12543.123) % 1;
  const spread = (Math.abs(wave) + Math.abs(other)) / 2;
  return Math.round(index % 3 === 0 ? 260 + spread * 230 : 20 + spread * 260);
});

export default function RangeHistogramSliderDemo() {
  const [range, setRange] = useState<SliderRange>([80, 320]);
  const [applied, setApplied] = useState<SliderRange>(range);
  const count = orders.filter(value => value >= applied[0] && value <= applied[1]).length;
  return (
    <div className={css.card}>
      <RangeHistogramSlider label="Order value" data={orders} min={0} max={500} step={5} bins={25} value={range}
        onChange={setRange} onCommit={setApplied} format={value => `$${value}`} thumbLabels={["Lowest order value", "Highest order value"]} />
      <p className={css.note} role="status">{count} of {orders.length} orders match</p>
    </div>
  );
}
```
