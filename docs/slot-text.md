# Slot text

Rolls each character of a number or label into its new value like a reel.

- Name: `slot-text`
- Tier: free, MIT licence
- Category: Text, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add slot-text
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/slot-text.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SlotText } from "@/components/uiframe/SlotText";
```

## Props

```ts
type SlotTextProps = {
  value: string | number;
  /** Formats a number. Defaults to grouped digits, 12,480. */
  format?: (value: number) => string;
  /** Seconds the first reel turns. */
  duration?: number;
  /** Seconds between one reel landing and the next, left to right. */
  stagger?: number;
  /** Extra full turns before landing. 0 rolls straight to the new character. */
  spins?: number;
  /** The end reels are matched from when the length changes. Numbers default to end, text to start. */
  align?: "start" | "end";
  /** Reads each new value to screen readers, politely. Use it when the change was not the reader's own action. */
  announce?: boolean;
  className?: string;
};
```

## Example

Runs as it is after `add slot-text --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Segmented } from "@/components/uiframe/Field";
import { SlotText } from "@/components/uiframe/SlotText";
import css from "./SlotText.module.css";

const periods: Record<string, { revenue: number; orders: number; note: string }> = {
  Week: { revenue: 8940, orders: 126, note: "Mon to Sun" },
  Month: { revenue: 41275, orders: 583, note: "1 to 31 March" },
  Year: { revenue: 486320, orders: 7014, note: "Since January" }
};
const dollars = (value: number) => "$" + value.toLocaleString("en-US");

export default function SlotTextDemo() {
  const [period, setPeriod] = useState("Month");
  const [live, setLive] = useState(false);
  const { revenue, orders, note } = periods[period];
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <Segmented label="Period" value={period} onChange={setPeriod} options={Object.keys(periods)} />
        <dl className={css.stats}>
          <div><dt>Revenue</dt><dd><SlotText value={revenue} format={dollars} announce /></dd></div>
          <div><dt>Orders</dt><dd><SlotText value={orders} spins={0} duration={.7} /></dd></div>
        </dl>
        <p className={css.note}>{note}</p>
      </div>
      <div className={css.launch}>
        <strong><SlotText value={live ? "Live now" : "Opens soon"} spins={2} announce /></strong>
        <Button variant="secondary" size="sm" onClick={() => setLive(!live)}>{live ? "Close store" : "Open store"}</Button>
      </div>
    </div>
  );
}
```
