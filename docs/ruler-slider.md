# Ruler slider

A tape measure that slides under a fixed needle, for measurements where every tick counts.

- Name: `ruler-slider`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add ruler-slider
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/ruler-slider.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { RulerSlider } from "@/components/uiframe/RulerSlider";
```

## Props

```ts
type RulerSliderProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  /** Called whenever a tick passes the needle, also while the tape coasts. */
  onChange?: (value: number) => void;
  /** Called once when the tape comes to rest. */
  onCommit?: (value: number) => void;
  min?: number;
  max?: number;
  /** Value of one small tick. */
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Default one labelled tick. */
  largeStep?: number;
  /** Small ticks from one labelled tick to the next. */
  majorEvery?: number;
  /** Pixels between small ticks. Wider is finer. */
  spacing?: number;
  format?: (value: number) => string;
  /** Shown after the readout and spoken with the value. */
  unit?: string;
  disabled?: boolean;
  name?: string;
  className?: string;
};
```

## Example

Runs as it is after `add ruler-slider --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { RulerSlider } from "@/components/uiframe/RulerSlider";
import css from "./RulerSlider.module.css";

export default function RulerSliderDemo() {
  const [height, setHeight] = useState(172);
  const [saved, setSaved] = useState(172);
  return (
    <div className={css.card}>
      <RulerSlider label="Your height" unit="cm" min={120} max={220} value={height} onChange={setHeight} onCommit={setSaved} />
      <p className={css.note}>A standing desk at {Math.round(saved * .61)}&nbsp;cm suits someone {saved}&nbsp;cm tall.</p>
      <RulerSlider label="Parcel weight" unit="kg" max={30} step={0.1} spacing={12} defaultValue={4.6} />
    </div>
  );
}
```
