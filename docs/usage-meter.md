# Usage meter

Shows what fills an allowance and how close it is to the limit.

- Name: `usage-meter`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add usage-meter
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/usage-meter.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { UsageMeter } from "@/components/uiframe/UsageMeter";
```

## Props

```ts
type UsageMeterProps = {
  /** What is measured, such as "Workspace storage". */
  label: string;
  /** What fills the allowance, strongest colour first. Up to four stay easy to tell apart. */
  segments: readonly UsageMeterSegment[];
  limit: number;
  unit?: string;
  decimals?: number;
  /** Share of the limit from which the meter warns. */
  warnAt?: number;
  freeLabel?: string;
  overLabel?: string;
  className?: string;
};

type UsageMeterSegment = { id: string; label: string; value: number };
```

## Example

Runs as it is after `add usage-meter --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { UsageMeter } from "@/components/uiframe/UsageMeter";
import css from "./UsageMeter.module.css";

const months: Record<string, [number, number, number]> = { june: [14.2, 8.6, 4.1], july: [21.4, 17.2, 8.1], august: [26.8, 21.5, 9.3] };

export default function UsageMeterDemo() {
  const [month, setMonth] = useState("june");
  const [files, media, backups] = months[month];
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <UsageMeter label="Workspace storage" unit="GB" limit={50} segments={[
          { id: "files", label: "Files", value: files },
          { id: "media", label: "Media", value: media },
          { id: "backups", label: "Backups", value: backups }
        ]} />
      </div>
      <Segmented label="Month" value={month} onChange={setMonth}
        options={[{ value: "june", label: "June" }, { value: "july", label: "July" }, { value: "august", label: "August" }]} />
    </div>
  );
}
```
