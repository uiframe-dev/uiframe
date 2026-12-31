# Metric card

One number with its change, its comparison and an optional trend line.

- Name: `metric-card`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add metric-card
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/metric-card.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { MetricCard } from "@/components/uiframe/MetricCard";
```

## Props

```ts
type MetricCardProps = {
  label: string;
  /** A number is formatted for you; a string is shown as given. */
  value: number | string;
  /** Number formatting, for example { style: "currency", currency: "USD" }. */
  format?: Intl.NumberFormatOptions;
  prefix?: string;
  suffix?: string;
  delta?: MetricCardDelta;
  /** The direction that counts as good news. "neither" keeps the change grey. */
  better?: "up" | "down" | "neither";
  /** What the number is compared with, such as "vs previous 30 days". */
  context?: ReactNode;
  /** Recent values, oldest first, drawn as a small line. Needs at least two. */
  trend?: readonly number[];
  loading?: boolean;
  /** Drops the edge and padding, for use inside another surface. */
  flush?: boolean;
  className?: string;
};

type MetricCardDelta = {
  /** Size of the change without a sign, such as "12%" or 4. The arrow and the sign come from `direction`. */
  value: string | number;
  direction: "up" | "down" | "flat";
};
```

## Example

Runs as it is after `add metric-card --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { MetricCard } from "@/components/uiframe/MetricCard";
import css from "./MetricCard.module.css";

export default function MetricCardDemo() {
  const [range, setRange] = useState("month");
  const month = range === "month";
  const context = month ? "vs previous 30 days" : "vs previous 7 days";
  return (
    <div className={css.demo}>
      <div className={css.grid}>
        <MetricCard label="Revenue" value={month ? 48250 : 11840} format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          delta={{ value: month ? "12.4%" : "3.1%", direction: "up" }} context={context}
          trend={month ? [31, 34, 33, 38, 37, 42, 41, 46, 48] : [9, 11, 10, 12, 11, 11.5, 11.8]} />
        <MetricCard label="Refund rate" value={month ? 2.8 : 3.4} suffix="%" better="down"
          delta={{ value: month ? "0.6 pts" : "0.3 pts", direction: month ? "down" : "up" }} context={context}
          trend={month ? [3.9, 3.6, 3.7, 3.2, 3.1, 2.9, 2.8] : [2.9, 3, 2.8, 3.1, 3.2, 3.4]} />
        <MetricCard label="Open orders" value={month ? 126 : 119} delta={{ value: "0", direction: "flat" }} context={context} />
        <MetricCard label="New customers" value={0} loading />
      </div>
      <div className={css.period}>
        <Segmented label="Period" value={range} onChange={setRange} options={[{ value: "month", label: "30 days" }, { value: "week", label: "7 days" }]} />
      </div>
    </div>
  );
}
```
