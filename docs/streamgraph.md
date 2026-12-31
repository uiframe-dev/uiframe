# Streamgraph

Shows how the mix of several layers swells and thins over time, with any layer isolated on demand.

- Name: `streamgraph`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add streamgraph
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/streamgraph.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Streamgraph } from "@/components/uiframe/Streamgraph";
```

## Props

```ts
type StreamgraphProps = {
  data: readonly StreamgraphDatum[];
  /** Layers from the middle out: the first runs through the centre, the rest alternate above and below it. */
  series: readonly StreamgraphSeries[];
  /** What is measured. Names the chart. */
  label: string;
  unit?: string;
  height?: number;
  /** "wiggle" keeps every layer as level as it can, "silhouette" centres the stack, "zero" stacks from a flat base. */
  offset?: StackOffset;
  formatValue?: (value: number) => string;
  hiddenSeries?: string[];
  defaultHiddenSeries?: string[];
  onHiddenSeriesChange?: (hidden: string[]) => void;
  onActiveChange?: (index: number | null, seriesKey: string | null) => void;
  legend?: boolean;
  /** Names each layer at its widest stretch, where the text fits. */
  directLabels?: boolean;
  categoryLabel?: string;
  emptyLabel?: string;
  className?: string;
};

type StreamgraphDatum = { key: string; label: string; axisLabel?: string; values: Readonly<Record<string, number | undefined>> };

type StreamgraphSeries = { key: string; label: string; /** A tone name or any CSS colour. */ color?: string };

type StackOffset = "zero" | "silhouette" | "wiggle";
```

## Example

Runs as it is after `add streamgraph --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { Streamgraph, type StreamgraphDatum } from "@/components/uiframe/Streamgraph";
import css from "./Streamgraph.module.css";

const series = [
  { key: "billing", label: "Billing" }, { key: "access", label: "Sign-in" }, { key: "exports", label: "Exports" },
  { key: "mobile", label: "Mobile app" }, { key: "other", label: "Other" }
];
const bump = (i: number, centre: number, width: number, size: number) => size * Math.exp(-(((i - centre) / width) ** 2));
const year: StreamgraphDatum[] = Array.from({ length: 52 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 0, 5) + i * 7 * 86_400_000);
  const name = date.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
  return {
    key: "w" + i, label: "Week of " + name, axisLabel: name,
    values: {
      billing: Math.round(34 + bump(i, 12, 6, 46) + bump(i, 39, 7, 38)), access: Math.round(22 + bump(i, 20, 5, 52) + Math.sin(i / 3) * 5),
      exports: Math.round(18 + bump(i, 31, 7, 40)), mobile: Math.round(10 + i * .7 + bump(i, 46, 5, 30)), other: Math.round(16 + Math.sin(i / 4) * 6)
    }
  };
});

export default function StreamgraphDemo() {
  const [range, setRange] = useState("Year");
  return (
    <div className={css.demo}>
      <Segmented label="Range" value={range} onChange={setRange} options={["Quarter", "Half year", "Year"]} />
      <div className={css.card}>
        <Streamgraph
          label="Support tickets by topic" unit="tickets" categoryLabel="Week" series={series}
          data={year.slice(range === "Quarter" ? -13 : range === "Half year" ? -26 : 0)}
        />
      </div>
    </div>
  );
}
```
