# Slider

Sets an approximate value or a range by dragging, with marks, a live readout and exact keyboard steps.

- Name: `slider`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: none beyond React 19
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add slider
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/slider.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Slider } from "@/components/uiframe/Slider";
```

## Props

```ts
type SliderProps = SliderSingleProps | SliderRangeProps;

type SliderSingleProps = SliderShared & {
  range?: false;
  value?: number;
  defaultValue?: number;
  /** Called on every step while dragging or pressing keys. */
  onChange?: (value: number) => void;
  /** Called once when a drag ends or a key changes the value. Put saves and requests here. */
  onCommit?: (value: number) => void;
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

type SliderRange = [number, number];
```

## Example

Runs as it is after `add slider --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { glyph } from "@/components/uiframe/core";
import { Slider, type SliderRange } from "@/components/uiframe/Slider";
import css from "./Slider.module.css";

export default function SliderDemo() {
  const [discount, setDiscount] = useState(15);
  const [amount, setAmount] = useState<SliderRange>([250, 1200]);
  const [saved, setSaved] = useState(15);
  return (
    <div className={css.card}>
      <Slider label="Discount" value={discount} onChange={setDiscount} onCommit={setSaved} max={40} step={5} format={value => `${value}%`}
        marks={[{ value: 0, label: "None" }, 10, { value: 20, label: "20%" }, 30, { value: 40, label: "40%" }]} />
      <p className={css.note}>Quotes now use {saved}%. The value is saved when you let go.</p>
      <Slider range label="Order value" value={amount} onChange={setAmount} max={2000} step={50} minGap={2}
        format={value => `$${value.toLocaleString("en-US")}`} thumbLabels={["Lowest order value", "Highest order value"]} />
      <Slider label="Screen brightness" defaultValue={70} format={value => `${value}%`}
        leading={<HugeiconsIcon icon={Moon02Icon} {...glyph} />} trailing={<HugeiconsIcon icon={Sun03Icon} {...glyph} />} />
      <Slider label="Seats in this plan" defaultValue={25} max={50} disabled />
    </div>
  );
}
```
