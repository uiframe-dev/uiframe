# Countdown

Counts down to a moment and turns into a finished state when it passes.

- Name: `countdown`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add countdown
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/countdown.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Countdown } from "@/components/uiframe/Countdown";
```

## Props

```ts
type CountdownProps = {
  /** The moment to count to: a Date, epoch milliseconds, or an ISO string. A string without an offset is read as
   *  wall-clock time in `timeZone`, or UTC, never in the visitor's own zone. */
  target: Date | number | string;
  timeZone?: string;
  /** Units to show. The largest one absorbs what the missing ones would have held. */
  units?: readonly CountdownUnit[];
  size?: "large" | "compact";
  /** Accessible name, such as "Registration closes in". */
  label?: string;
  completeLabel?: ReactNode;
  /** Called once, when the target passes while the component is mounted. */
  onComplete?: () => void;
  /** Epoch milliseconds now. Pass a server-corrected clock when the device clock cannot be trusted. */
  clock?: () => number;
  className?: string;
  ref?: Ref<HTMLDivElement>;
};

type CountdownUnit = "days" | "hours" | "minutes" | "seconds";
```

## Example

Runs as it is after `add countdown --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Countdown } from "@/components/uiframe/Countdown";
import css from "./Countdown.module.css";

export default function CountdownDemo() {
  const [start, setStart] = useState<number | null>(null);
  const [short, setShort] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { const now = Date.now(); setStart(now); setShort(now + 90_000); }, []);
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <p className={css.title}>Summer workshop starts in</p>
        <Countdown target={start === null ? NaN : start + 12 * 864e5 + 7 * 36e5 + 42 * 6e4} label="Summer workshop starts in" />
      </div>
      <div className={css.row}>
        <span>{open ? "Booking is" : "Booking opens in"}</span>
        <Countdown size="compact" target={short ?? NaN} units={["minutes", "seconds"]} label={open ? "Booking" : "Booking opens in"} completeLabel="Open now" onComplete={() => setOpen(true)} />
        <Button size="sm" variant="secondary" onClick={() => { setOpen(false); setShort(Date.now() + 5000); }}>Skip to 5 seconds</Button>
      </div>
    </div>
  );
}
```
