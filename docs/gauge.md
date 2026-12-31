# Gauge

Shows one value against a known range, with named bands that say when it needs attention.

- Name: `gauge`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 7, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add gauge
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/gauge.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Gauge } from "@/components/uiframe/Gauge";
```

## Props

```ts
type GaugeProps = {
  value: number;
  min?: number;
  max?: number;
  /** What is measured. */
  label: string;
  /** Second caption line, such as "360 of 500 GB". */
  detail?: string;
  /** Colour when no band applies. */
  tone?: ChartTone;
  /** Bands by starting value. The highest one reached sets the colour and shows its label. */
  bands?: readonly GaugeBand[];
  /** Number in the middle. Defaults to the share of the range as a percentage. */
  formatValue?: (value: number, share: number) => string;
  /** Small text after the number. Defaults to "%" with the default format. */
  unit?: string;
  /** Widest the ring gets, in pixels. It shrinks with its container. */
  size?: number;
  className?: string;
};

type ChartTone = "accent" | "green" | "amber" | "red" | "neutral";

type GaugeBand = { from: number; tone: ChartTone; label: string };
```

## Example

Runs as it is after `add gauge --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { Gauge, type GaugeBand } from "@/components/uiframe/Gauge";
import css from "./Gauge.module.css";

const bands: GaugeBand[] = [
  { from: 0, tone: "green", label: "Healthy" }, { from: 70, tone: "amber", label: "Filling up" }, { from: 90, tone: "red", label: "Critical" }
];
const volumes: Record<string, { value: number; detail: string }> = {
  Media: { value: 48, detail: "240 of 500 GB" }, Backups: { value: 76, detail: "380 of 500 GB" }, Logs: { value: 94, detail: "470 of 500 GB" }
};

export default function GaugeDemo() {
  const [volume, setVolume] = useState("Backups");
  return (
    <div className={css.demo}>
      <Segmented label="Storage volume" value={volume} onChange={setVolume} options={Object.keys(volumes)} />
      <div className={css.card}>
        <Gauge label="Storage used" {...volumes[volume]} bands={bands} />
        <Gauge label="Response time" value={184} max={400} unit="ms" formatValue={value => String(Math.round(value))} detail="Median, last hour" />
      </div>
    </div>
  );
}
```
