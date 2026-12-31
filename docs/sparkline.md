# Sparkline

A small trend line beside a number, readable point by point with the pointer or the keyboard.

- Name: `sparkline`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add sparkline
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/sparkline.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Sparkline } from "@/components/uiframe/Sparkline";
```

## Props

```ts
type SparklineProps = {
  /** Points in order, oldest first. */
  data: readonly number[];
  /** What is measured. Names the chart. */
  label: string;
  /** Headline at rest. While reading, it shows the point under the cursor. Defaults to the latest point. */
  value?: string;
  /** Short aside at rest, such as "+4.1%". */
  change?: string;
  tone?: ChartTone;
  /** Plot height in pixels. The width follows the container. */
  height?: number;
  /** One label per point, such as a date. Shown and announced while reading. */
  labels?: readonly string[];
  formatValue?: (value: number, index: number) => string;
  /** Quiet fill under the line. */
  area?: boolean;
  /** Pointer and keyboard reading. Turn it off in dense tables to save tab stops. */
  interactive?: boolean;
  /** Hides the headline row and leaves only the line, for table cells. */
  bare?: boolean;
  className?: string;
};

type ChartTone = "accent" | "green" | "amber" | "red" | "neutral";
```

## Example

Runs as it is after `add sparkline --example`, which also brings its stylesheet and sample data.

```tsx
import { Sparkline } from "@/components/uiframe/Sparkline";
import css from "./Sparkline.module.css";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const cards = [
  { label: "Sign-ups", data: [84, 92, 88, 101, 97, 72, 69, 95, 108, 104, 118, 121, 90, 128], change: "+18%", tone: "green" as const },
  { label: "Projects", data: [310, 312, 318, 316, 324, 322, 321, 330, 334, 341, 339, 348, 347, 356], change: "+4.1%" },
  { label: "Error rate", data: [.8, .7, .9, .8, 1.1, .9, .8, 1, 1.4, 1.2, 1.7, 2.1, 1.9, 2.4], change: "+0.5 pts", tone: "red" as const, percent: true }
];
const rows = [
  { name: "Search API", data: [42, 40, 44, 41, 39, 43, 40, 38, 41, 39], now: "39 ms" },
  { name: "Checkout", data: [118, 121, 117, 130, 142, 139, 151, 148, 160, 158], now: "158 ms" },
  { name: "Exports", data: [402, 390, 377, 381, 360, 342, 350, 331, 318, 322], now: "322 ms" }
];

export default function SparklineDemo() {
  return (
    <div className={css.demo}>
      <div className={css.cards}>
        {cards.map(({ percent, ...card }) => (
          <div key={card.label} className={css.card}>
            <Sparkline {...card} labels={days} formatValue={percent ? value => value.toFixed(1) + "%" : undefined} />
          </div>
        ))}
      </div>
      <div className={css.card}>
        <table className={css.table}>
          <thead><tr><th scope="col">Service</th><th scope="col">Last 10 days</th><th scope="col">Median</th></tr></thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td><Sparkline bare interactive={false} area={false} height={28} tone="neutral" label={`${row.name} median response time`} data={row.data} /></td>
                <td>{row.now}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```
