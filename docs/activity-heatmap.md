# Activity heatmap

Shows a year of daily activity as a calendar of squares, for spotting rhythm, streaks and quiet weeks.

- Name: `activity-heatmap`
- Tier: free, MIT licence
- Category: Charts, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 11, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add activity-heatmap
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/activity-heatmap.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ActivityHeatmap } from "@/components/uiframe/ActivityHeatmap";
```

## Props

```ts
type ActivityHeatmapProps = {
  /** One entry per day, oldest first. Missing days count as zero. */
  days: readonly ActivityHeatmapDay[];
  /** Accessible name of the grid, such as "Deploys in 2026". */
  label: string;
  /** Finishes the summary: "1,284 deploys in {period}". */
  period: string;
  unit?: { one: string; other: string };
  /** Upper bounds of levels one to three. Defaults to quarters of the busiest day. */
  thresholds?: readonly [number, number, number];
  weekStartsOn?: 0 | 1;
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
  /** Controls beside the summary, such as a range switch. */
  actions?: ReactNode;
  locale?: string;
  className?: string;
};

type ActivityHeatmapDay = { /** YYYY-MM-DD */ date: string; count: number };
```

## Example

Runs as it is after `add activity-heatmap --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { ActivityHeatmap, type ActivityHeatmapDay } from "@/components/uiframe/ActivityHeatmap";
import { Segmented } from "@/components/uiframe/Field";
import css from "./ActivityHeatmap.module.css";

function year(of: number, seed: number) {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const days: ActivityHeatmapDay[] = [];
  for (let time = Date.UTC(of, 0, 1), i = 0; new Date(time).getUTCFullYear() === of; time += 86_400_000, i++) {
    const weekday = new Date(time).getUTCDay(), weekend = weekday === 0 || weekday === 6;
    const pace = 5 + Math.sin(i / 26 + of) * 3.4 + i / 120, quiet = random() < (weekend ? .72 : .14) || (i > 212 && i < 226);
    days.push({ date: new Date(time).toISOString().slice(0, 10), count: quiet ? 0 : Math.max(1, Math.round(pace * (weekend ? .4 : 1) * (.35 + random() * 1.3))) });
  }
  return days;
}
const years: Record<string, ActivityHeatmapDay[]> = { "2025": year(2025, 2100), "2026": year(2026, 88000) };

export default function ActivityHeatmapDemo() {
  const [shown, setShown] = useState("2026");
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className={css.card}>
      <ActivityHeatmap
        days={years[shown]} label={`Deploys in ${shown}`} period={shown} unit={{ one: "deploy", other: "deploys" }} weekStartsOn={1}
        selectedDate={selected} onSelectDate={date => setSelected(date === selected ? null : date)}
        actions={<div className={css.years}><Segmented label="Year" value={shown} onChange={setShown} options={Object.keys(years)} /></div>}
      />
    </div>
  );
}
```
