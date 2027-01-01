# Slope chart

Compares two moments for a handful of items, showing which rose, which fell and how their ranks moved.

- Name: `slope-chart`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 11, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add slope-chart
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/slope-chart.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SlopeChart } from "@/components/uiframe/SlopeChart";
```

## Props

```ts
type SlopeChartProps = {
  /** Three to ten items read best. Keys keep the lines stable when the data changes. */
  data: readonly SlopeChartItem[];
  /** What is measured. Names the chart. */
  label: string;
  /** Column headings, such as "Q1" and "Q2". */
  startLabel: string;
  endLabel: string;
  formatValue?: (value: number) => string;
  /** The change in the tooltip, such as "+1.5 pts". */
  formatChange?: (change: number, item: SlopeChartItem) => string;
  /** Plot height in pixels. Defaults to 44 per item. */
  height?: number;
  /** The item the story is about, drawn in the accent. */
  highlightKey?: string | null;
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** Rank movement beside each end value. */
  ranks?: boolean;
  /** First column of the screen reader table. */
  categoryLabel?: string;
  emptyLabel?: string;
  className?: string;
};

type SlopeChartItem = { key: string; label: string; start: number; end: number };
```

## Example

Runs as it is after `add slope-chart --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { SlopeChart } from "@/components/uiframe/SlopeChart";
import css from "./SlopeChart.module.css";

const channels = [["email", "Email"], ["search", "Search"], ["referral", "Referrals"], ["direct", "Direct"], ["paid", "Paid search"], ["social", "Social"]];
const steps: Record<string, [number, number][]> = {
  trial: [[3.1, 4.6], [3.4, 3.7], [4.2, 4.1], [2.6, 2.9], [2.3, 1.8], [1.4, 1.9]],
  paid: [[1.2, 2.4], [1.6, 1.5], [2.1, 2.2], [1.1, 1.3], [.9, .6], [.5, .8]]
};

export default function SlopeChartDemo() {
  const [step, setStep] = useState("trial");
  return (
    <div className={css.demo}>
      <Segmented label="Conversion step" value={step} onChange={setStep} options={[{ value: "trial", label: "Visit to trial" }, { value: "paid", label: "Visit to paid" }]} />
      <div className={css.card}>
        <SlopeChart
          label="Conversion by channel" startLabel="Before" endLabel="After" highlightKey="email" categoryLabel="Channel"
          formatValue={value => value.toFixed(1) + "%"} formatChange={change => (change > 0 ? "+" : "") + change.toFixed(1).replace("-", "−") + " pts"}
          data={channels.map(([key, label], i) => ({ key, label, start: steps[step][i][0], end: steps[step][i][1] }))}
        />
      </div>
    </div>
  );
}
```
