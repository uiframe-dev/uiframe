# Brush chart

Explores a long daily series through a window you drag, resize or step with the keyboard.

- Name: `brush-chart`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add brush-chart
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/brush-chart.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { BrushChart } from "@/components/uiframe/BrushChart";
```

## Props

```ts
type BrushChartProps = {
  /** Points in ascending time order. Calendar labels follow `timeZone`. */
  data: readonly BrushChartDatum[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  formatTick?: (value: number) => string;
  /** Dates in the tooltip, the table and the announcements. */
  formatDate?: (date: Date) => string;
  /** Labels under the axis. `unit` is what one step covers. */
  formatAxisDate?: (date: Date, unit: "day" | "month" | "year") => string;
  /** Language of the default number and date formats, such as "de-DE". */
  locale?: string;
  /** Time zone the days belong to, such as "Europe/Berlin". Fixed by default, so the server and the browser agree. */
  timeZone?: string;
  /** Translations. Anything left out stays in English. */
  labels?: Partial<BrushChartLabels>;
  /** Things that happened, marked on both charts. */
  events?: readonly BrushChartEvent[];
  /** The window. A new value from outside glides there. */
  range?: BrushChartRange;
  defaultRange?: BrushChartRange;
  onRangeChange?: (range: BrushChartRange) => void;
  /** Smallest window in milliseconds. */
  minSpan?: number;
  height?: number;
  overviewHeight?: number;
  emptyLabel?: string;
  className?: string;
};

type BrushChartDatum = { date: Date | number; value: number };

type BrushChartLabels = {
  date: string; value: string; event: string; day: string; average: string; window: string; start: string; end: string; help: string;
  /** Joins two dates: "Mar 1 to Mar 31". */
  span: (from: string, to: string) => string;
};

type BrushChartEvent = { date: Date | number; label: string; description?: string };

type BrushChartRange = [number, number];
```

## Example

Runs as it is after `add brush-chart --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { BrushChart, type BrushChartRange } from "@/components/uiframe/BrushChart";
import { Button } from "@/components/uiframe/Button";
import css from "./BrushChart.module.css";

const day = 86_400_000, end = Date.UTC(2026, 10, 30), length = 540;
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const data = Array.from({ length }, (_, i) => {
  const date = end - (length - 1 - i) * day, weekday = new Date(date).getUTCDay();
  const base = 900 + i * 2.6 + Math.sin(i / 38) * 210 + (i > 372 ? 260 : 0) - (i > 226 && i < 233 ? 620 : 0);
  return { date, value: Math.round(base * (weekday === 0 || weekday === 6 ? .74 : 1) + random() * 170) };
});
const events = [
  { date: data[229].date, label: "Queue outage", description: "Orders were delayed for six days" },
  { date: data[373].date, label: "New checkout", description: "Rolled out to every region" }
];
const presets: [string, BrushChartRange][] = [
  ["30 days", [end - 30 * day, end]], ["90 days", [end - 90 * day, end]], ["1 year", [end - 365 * day, end]], ["All", [data[0].date, end]]
];

export default function BrushChartDemo() {
  const [range, setRange] = useState<BrushChartRange>(presets[2][1]);
  return (
    <div className={css.card}>
      <div className={css.head}>
        <strong>Orders per day</strong>
        <div className={css.presets} role="group" aria-label="Range">
          {presets.map(([name, value]) => {
            const on = value[0] === range[0] && value[1] === range[1];
            return <Button key={name} size="sm" variant={on ? "secondary" : "ghost"} aria-pressed={on} onClick={() => setRange(value)}>{name}</Button>;
          })}
        </div>
      </div>
      <BrushChart label="Orders" formatDate={date => date.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" })} unit="orders" data={data} events={events} range={range} onRangeChange={setRange} />
    </div>
  );
}
```
