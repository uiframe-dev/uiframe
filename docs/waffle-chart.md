# Waffle chart

Turns shares into a hundred countable squares that travel to their new group when the data changes.

- Name: `waffle-chart`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 11, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add waffle-chart
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/waffle-chart.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { WaffleChart } from "@/components/uiframe/WaffleChart";
```

## Props

```ts
type WaffleChartProps = {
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

type WaffleChartDatum = { key: string; label: string; value: number; /** A tone name or any CSS colour. */ color?: string };
```

## Example

Runs as it is after `add waffle-chart --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { WaffleChart } from "@/components/uiframe/WaffleChart";
import css from "./WaffleChart.module.css";

const work = [["features", "New features"], ["fixes", "Bug fixes"], ["support", "Customer requests"], ["upkeep", "Upkeep"], ["research", "Research"]];
const quarters: Record<string, number[]> = { Q1: [412, 296, 188, 142, 62], Q2: [486, 212, 204, 118, 96], Q3: [538, 148, 172, 164, 128] };

export default function WaffleChartDemo() {
  const [quarter, setQuarter] = useState("Q1");
  return (
    <div className={css.demo}>
      <Segmented label="Quarter" value={quarter} onChange={setQuarter} options={Object.keys(quarters)} />
      <div className={css.card}>
        <WaffleChart label={`Engineering time, ${quarter} 2026`} unit="days" data={work.map(([key, label], i) => ({ key, label, value: quarters[quarter][i] }))} />
      </div>
    </div>
  );
}
```
