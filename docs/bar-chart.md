# Bar chart

Compares one measure across days or categories, with an average line and a headline that follows the bar you read.

- Name: `bar-chart`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add bar-chart
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/bar-chart.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { BarChart } from "@/components/uiframe/BarChart";
```

## Props

```ts
type BarChartProps = {
  data: readonly BarChartDatum[];
  /** What is measured, such as "Active minutes". */
  label: string;
  /** The range on show, under the headline. */
  period?: string;
  /** Unit after each value, such as "min". */
  unit?: string;
  /** Headline label at rest and while a bar is read. */
  averageLabel?: string;
  valueLabel?: string;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  showAverage?: boolean;
  /** The readout above the plot. Without it, name the numbers around the chart. */
  headline?: boolean;
  /** Plot height in pixels. The width follows the container. */
  height?: number;
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  emptyLabel?: string;
  className?: string;
};

type BarChartDatum = {
  /** Stable identity, such as an ISO date. A bar that keeps its key morphs when the range changes. */
  key: string;
  /** Full name, such as "Mon, Sep 14". */
  label: string;
  /** Short name under the bar. */
  axisLabel?: string;
  value: number;
};
```

## Example

Runs as it is after `add bar-chart --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { BarChart, type BarChartDatum } from "@/components/uiframe/BarChart";
import { Segmented } from "@/components/uiframe/Field";
import css from "./BarChart.module.css";

const counts = [38, 41, 29, 46, 21, 14, 52, 44, 49, 37, 55, 24, 18, 61, 47, 53, 42, 58, 27, 19, 66, 51, 57, 45, 63, 30, 22, 71, 54, 62];
const start = Date.UTC(2026, 8, 1);
const format = (time: number, options: Intl.DateTimeFormatOptions) => new Date(time).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
const month = counts.map((value, i) => {
  const time = start + i * 86_400_000;
  return { key: new Date(time).toISOString().slice(0, 10), label: format(time, { weekday: "short", month: "short", day: "numeric" }), time, value };
});
const ranges: Record<string, { period: string; data: BarChartDatum[] }> = {
  "7 days": { period: "Sep 24 to 30, 2026", data: month.slice(-7).map(day => ({ ...day, axisLabel: format(day.time, { weekday: "short" }) })) },
  "14 days": { period: "Sep 17 to 30, 2026", data: month.slice(-14).map(day => ({ ...day, axisLabel: format(day.time, { day: "numeric" }) })) },
  "30 days": { period: "September 2026", data: month.map(day => ({ ...day, axisLabel: format(day.time, { day: "numeric" }) })) }
};

export default function BarChartDemo() {
  const [range, setRange] = useState("14 days");
  return (
    <div className={css.demo}>
      <Segmented label="Range" value={range} onChange={setRange} options={Object.keys(ranges)} />
      <div className={css.card}><BarChart label="Tickets resolved" unit="tickets" {...ranges[range]} /></div>
    </div>
  );
}
```
