# Line chart

Plots one or more measures over time with a shared crosshair, series toggles and smooth range changes.

- Name: `line-chart`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add line-chart
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/line-chart.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { LineChart } from "@/components/uiframe/LineChart";
```

## Props

```ts
type LineChartProps = {
  data: readonly LineChartDatum[];
  series: readonly LineChartSeries[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  /** Plot height in pixels. The width follows the container. */
  height?: number;
  formatValue?: (value: number, series: LineChartSeries) => string;
  formatTick?: (value: number) => string;
  hiddenSeries?: string[];
  defaultHiddenSeries?: string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  /** Follows the crosshair, with null when it leaves. Drive a headline from it. */
  onActiveChange?: (index: number | null, datum: LineChartDatum | null) => void;
  /** Dims the lines while the next range loads, or shows a placeholder when there is nothing yet. */
  loading?: boolean;
  emptyLabel?: string;
  /** Series toggles above the plot. Defaults to on with more than one series. */
  legend?: boolean;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  curve?: "smooth" | "linear";
  /** "zero" keeps zero on the axis; "fit" uses the range of the data, for values that never come near zero. */
  baseline?: "zero" | "fit";
  className?: string;
};

type LineChartDatum = {
  key: string;
  /** Full name of the point, such as "Tue, Sep 1". */
  label: string;
  /** Text under the axis. Leave it out for points that need none; the chart thins the rest to fit. */
  axisLabel?: string;
  /** Series key to number. A missing value leaves a gap in the line. */
  values: Readonly<Record<string, number | null | undefined>>;
};

type LineChartSeries = {
  key: string;
  label: string;
  /** A tone name or any CSS colour. Defaults to the kit's series order. */
  color?: string;
  /** For a comparison, such as the previous period or a target. */
  dashed?: boolean;
  /** Quiet fill under the line. Defaults to on for the first series. */
  area?: boolean;
};
```

## Example

Runs as it is after `add line-chart --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { CountdownDigits } from "@/components/uiframe/CountdownDigits";
import { Segmented } from "@/components/uiframe/Field";
import { LineChart, type LineChartDatum } from "@/components/uiframe/LineChart";
import css from "./LineChart.module.css";

const end = Date.UTC(2026, 10, 30);
const name = (time: number, weekday: boolean) =>
  new Date(time).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", weekday: weekday ? "short" : undefined });
const all: LineChartDatum[] = Array.from({ length: 90 }, (_, i) => {
  const time = end - (89 - i) * 86_400_000, day = new Date(time).getUTCDay(), weekend = day === 0 || day === 6;
  const wave = Math.sin(i / 6) * 60 + Math.sin(i / 2.3) * 34;
  return {
    key: String(time), label: name(time, true), axisLabel: name(time, false),
    values: { web: Math.round((620 + i * 6.4 + wave) * (weekend ? .74 : 1)), mobile: Math.round((280 + i * 4.4 + wave * .5) * (weekend ? 1.14 : 1)), target: 760 + i * 4 }
  };
});
const series = [{ key: "web", label: "Web" }, { key: "mobile", label: "Mobile" }, { key: "target", label: "Web target", dashed: true, color: "neutral" }];

export default function LineChartDemo() {
  const [range, setRange] = useState("30");
  const [active, setActive] = useState<LineChartDatum | null>(null);
  const data = all.slice(-Number(range)), shown = active ?? data[data.length - 1];
  return (
    <div className={css.demo}>
      <Segmented
        label="Range" value={range} onChange={setRange}
        options={[{ value: "14", label: "14 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]}
      />
      <div className={css.card}>
        <div className={css.head}>
          <span>Sessions, {shown.label}</span>
          <strong><CountdownDigits value={((shown.values.web ?? 0) + (shown.values.mobile ?? 0)).toLocaleString("en-US")} /></strong>
        </div>
        <LineChart label="Sessions by platform" data={data} series={series} onActiveChange={(_, datum) => setActive(datum)} />
      </div>
    </div>
  );
}
```
