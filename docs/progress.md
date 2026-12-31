# Progress

Shows how much of a task is done, or that work goes on when the amount is unknown.

- Name: `progress`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add progress
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/progress.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Progress } from "@/components/uiframe/Progress";
```

## Props

```ts
type ProgressProps = {
  /** How much is done, out of `max`. Null when the amount is not known yet: the bar then only shows that work goes on. */
  value: number | null;
  max?: number;
  /** What is progressing. Shown above the bar and used as its name. */
  label?: string;
  /** Keeps the label for assistive technology only. */
  hideLabel?: boolean;
  /** Shows the percentage, and a check at the end. */
  showValue?: boolean;
  /** One quiet line under the bar, such as "240 of 412 rows". */
  hint?: ReactNode;
  /** The work stopped. Say why in `hint`. */
  failed?: boolean;
  className?: string;
};
```

## Example

Runs as it is after `add progress --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Progress } from "@/components/uiframe/Progress";
import css from "./Progress.module.css";

const size = 412;

export default function ProgressDemo() {
  const [rows, setRows] = useState(148);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setRows(now => Math.min(size, now + 37)), 420);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => { if (rows === size) setRunning(false); }, [rows]);
  return (
    <div className={css.demo}>
      <Progress label="Importing customers.csv" value={rows} max={size} showValue hint={`${rows} of ${size} rows`} />
      <Progress label="Checking for duplicates" value={null} hint="This can take a minute" />
      <Progress label="Uploading catalogue.pdf" value={62} showValue failed hint="The connection was lost. Your file is still here." />
      <Button variant="secondary" size="sm" className={css.button} onClick={() => {
        if (rows === size) setRows(0);
        setRunning(!running);
      }}>{running ? "Pause import" : rows === size ? "Import again" : "Continue import"}</Button>
    </div>
  );
}
```
