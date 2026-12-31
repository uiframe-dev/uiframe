# Donut chart

Splits a whole into its parts, with a legend that hides segments and a centre that reads the active one.

- Name: `donut-chart`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add donut-chart
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/donut-chart.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { DonutChart } from "@/components/uiframe/DonutChart";
```

## Props

```ts
type DonutChartProps = {
  /** Parts of the whole. Values of zero or less are left out. */
  data: readonly DonutChartDatum[];
  /** What the whole is, such as "Visits by source". */
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  /** Centre label at rest, above the total. */
  totalLabel?: string;
  /** Widest the ring gets, in pixels. */
  size?: number;
  thickness?: number;
  /** Parts below this share join one grouped segment, when at least two would. */
  groupBelow?: number;
  /** Most segments drawn, counting the grouped one. */
  maxSegments?: number;
  otherLabel?: string;
  /** The pinned segment. Hover and focus preview others without changing it. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  hiddenKeys?: string[];
  defaultHiddenKeys?: string[];
  onHiddenKeysChange?: (keys: string[]) => void;
  /** What a legend row does: show and hide its segment, or pin it. */
  legendAction?: "toggle" | "select";
  legend?: boolean;
  emptyLabel?: string;
  className?: string;
};

type DonutChartDatum = { key: string; label: string; value: number; /** A tone name or any CSS colour. */ color?: string };
```

## Example

Runs as it is after `add donut-chart --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { DonutChart } from "@/components/uiframe/DonutChart";
import { Segmented } from "@/components/uiframe/Field";
import css from "./DonutChart.module.css";

const names = { search: "Search", direct: "Direct", social: "Social", email: "Email", partner: "Partner links", ads: "Ads", print: "Print codes" };
const months: Record<string, number[]> = {
  September: [4210, 2380, 1190, 640, 420, 120, 90], October: [4680, 2210, 1760, 890, 460, 150, 110], November: [5120, 2640, 1480, 1310, 610, 170, 130]
};

export default function DonutChartDemo() {
  const [month, setMonth] = useState("November");
  const data = Object.entries(names).map(([key, label], i) => ({ key, label, value: months[month][i] }));
  return (
    <div className={css.demo}>
      <Segmented label="Month" value={month} onChange={setMonth} options={Object.keys(months)} />
      <div className={css.card}><DonutChart label="Visits by source" unit="visits" data={data} /></div>
    </div>
  );
}
```
