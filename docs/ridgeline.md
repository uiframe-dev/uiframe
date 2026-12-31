# Ridgeline

Compares how values are spread across groups, one overlapping curve per group with its median and quartiles.

- Name: `ridgeline`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add ridgeline
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/ridgeline.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Ridgeline } from "@/components/uiframe/Ridgeline";
```

## Props

```ts
type RidgelineProps = {
  /** One ridge per series, top to bottom. */
  series: readonly RidgelineSeries[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  /** Range of the axis. Fix it to keep the axis still across datasets. */
  domain?: readonly [number, number];
  /** How far the tallest ridge rises into the rows above, in rows. */
  overlap?: number;
  rowHeight?: number;
  /** Smoothing in value units. Chosen per series by default. */
  bandwidth?: number;
  /** Shades each ridge by its median, with a scale under the axis. */
  tint?: boolean;
  /** The lifted ridge. */
  active?: string | null;
  defaultActive?: string | null;
  onActiveChange?: (id: string | null) => void;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  emptyLabel?: string;
  className?: string;
};

type RidgelineSeries = { id: string; label: string; /** Raw observations. The ridge is their smoothed distribution. */ values: readonly number[] };
```

## Example

Runs as it is after `add ridgeline --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { Ridgeline, type RidgelineSeries } from "@/components/uiframe/Ridgeline";
import css from "./Ridgeline.module.css";

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
const sample = (centre: number, spread: number, second?: number) =>
  Array.from({ length: 160 }, (_, i) => Math.max(20, Math.round((second && i % 3 === 0 ? second : centre) + normal() * spread)));

const screens = ["Sign-in", "Search", "Dashboard", "Reports", "Checkout", "File upload", "Exports"];
const build = (shapes: number[][]): RidgelineSeries[] => shapes.map(([centre, spread, second], i) => ({ id: screens[i], label: screens[i], values: sample(centre, spread, second) }));
const releases: Record<string, RidgelineSeries[]> = {
  before: build([[120, 26], [168, 30], [232, 36, 340], [286, 44], [318, 40], [392, 52], [448, 54, 330]]),
  after: build([[104, 22], [118, 24], [176, 28], [204, 32, 300], [212, 28], [336, 46], [352, 44]])
};

export default function RidgelineDemo() {
  const [release, setRelease] = useState("before");
  return (
    <div className={css.demo}>
      <Segmented label="Release" value={release} onChange={setRelease} options={[{ value: "before", label: "Before caching" }, { value: "after", label: "After caching" }]} />
      <div className={css.card}><Ridgeline label="Response time by screen" unit="ms" categoryLabel="Screen" domain={[0, 640]} series={releases[release]} /></div>
    </div>
  );
}
```
