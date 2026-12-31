# Stats band

Headline figures that count up once, each with a small chart to back it up.

- Name: `stats-band`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add stats-band
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/stats-band.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { StatsBand } from "@/components/uiframe/StatsBand";
```

## Props

```ts
type StatsBandProps = {
  title?: ReactNode;
  description?: ReactNode;
  items: readonly StatsBandItem[];
  layout?: "plain" | "divided";
  /** Where the figures come from, or that they are examples. */
  note?: ReactNode;
  /** Accessible name when there is no title. */
  label?: string;
  locale?: string;
  className?: string;
};

type StatsBandItem = {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** "compact" shows 1,240,000 as 1.24M. */
  notation?: "standard" | "compact";
  detail?: ReactNode;
  /** A second line that replaces `detail` while the stat is hovered or focused. */
  context?: ReactNode;
  visual?: StatsBandVisual;
};

type StatsBandVisual = { summary: string } & (
  | { kind: "trend"; values: readonly number[] }
  /** Bars; the ones up to `marked` (an index) are drawn in full colour, the rest quiet. */
  | { kind: "bars"; values: readonly number[]; marked?: number }
  /** A strip of days: true is a normal day, false one with a problem. */
  | { kind: "days"; values: readonly boolean[] }
  /** A field of dots with this share (0 to 1) filled. */
  | { kind: "share"; value: number }
  /** A dotted world map with these places lit, as longitude and latitude. */
  | { kind: "map"; points: readonly (readonly [longitude: number, latitude: number])[] }
);
```

## Example

Runs as it is after `add stats-band --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { StatsBand, type StatsBandItem } from "@/components/uiframe/StatsBand";
import css from "./StatsBand.module.css";

const items: StatsBandItem[] = [
  { label: "Records kept", value: 128400, notation: "compact", decimals: 1, detail: "Across all workspaces", context: "Up from 96K in January",
    visual: { kind: "trend", summary: "Rising over twelve months", values: [71, 74, 73, 80, 84, 83, 91, 96, 101, 109, 118, 128] } },
  { label: "Service uptime", value: 99.95, decimals: 2, suffix: "%", detail: "Last 45 days", context: "Two days with short interruptions",
    visual: { kind: "days", summary: "43 of 45 days without an interruption", values: Array.from({ length: 45 }, (_, day) => day !== 12 && day !== 31) } },
  { label: "Typical search time", value: 84, suffix: "ms", detail: "Median of all searches", context: "The darker bars hold most searches",
    visual: { kind: "bars", summary: "Most searches finish between 40 and 120 milliseconds", marked: 5, values: [3, 9, 21, 34, 41, 38, 30, 22, 14, 9, 6, 4, 2, 1] } },
  { label: "Cities with a workspace", value: 14, detail: "On six continents", context: "Nairobi and Osaka are the newest",
    visual: { kind: "map", summary: "Fourteen cities spread over six continents", points: [
      [-122, 47], [-99, 19], [-74, 41], [-47, -23], [-9, 39], [13, 52], [29, 41], [37, -1], [18, -34], [77, 13], [104, 1], [135, 35], [151, -34], [175, -37]
    ] } }
];

export default function StatsBandDemo() {
  const [layout, setLayout] = useState("plain");
  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={layout} onChange={setLayout} options={[{ value: "plain", label: "Plain" }, { value: "divided", label: "Divided" }]} />
      </div>
      <div className={css.frame}>
        <StatsBand key={layout} layout={layout as "plain" | "divided"} title="A year in four numbers" description="One figure per question, with the picture behind it."
          items={items} note="Example data for this preview, not real measurements." />
      </div>
    </div>
  );
}
```
