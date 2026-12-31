# Animated counter

A number whose digits roll to each new value, so a change is easy to notice.

- Name: `animated-counter`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add animated-counter
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/animated-counter.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { AnimatedCounter } from "@/components/uiframe/AnimatedCounter";
```

## Props

```ts
type AnimatedCounterProps = {
  value: number;
  /** Small text above the number. */
  label?: ReactNode;
  /** Text right before the number, such as "$". */
  prefix?: string;
  /** Text right after the number, such as "%". */
  suffix?: string;
  /** Fixed number of fraction digits. */
  decimals?: number;
  /** Number formatting. Fixed by default, so the server and the browser print the same text. */
  locale?: string;
  size?: "sm" | "md" | "lg";
  /** Rolls up from zero the first time the number scrolls into view. */
  rollOnView?: boolean;
  /** Reads each new value aloud. Leave it off for values that change often. */
  announce?: boolean;
  className?: string;
};
```

## Example

Runs as it is after `add animated-counter --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { AnimatedCounter } from "@/components/uiframe/AnimatedCounter";
import { Button } from "@/components/uiframe/Button";
import css from "./AnimatedCounter.module.css";

export default function AnimatedCounterDemo() {
  const [total, setTotal] = useState(9862.4);
  const [orders, setOrders] = useState(97);
  return (
    <div className={css.demo}>
      <AnimatedCounter size="lg" label="Sales this week" value={total} decimals={2} prefix="€" rollOnView announce />
      <div className={css.row}>
        <AnimatedCounter size="sm" label="Orders" value={orders} />
        <AnimatedCounter size="sm" label="Average order" value={orders ? total / orders : 0} decimals={2} prefix="€" />
        <AnimatedCounter size="sm" label="Weekly goal" value={total / 200} decimals={0} suffix="%" />
      </div>
      <div className={css.actions}>
        <Button onClick={() => { setTotal(total + 148.75); setOrders(orders + 1); }}>Add order</Button>
        <Button variant="secondary" disabled={orders <= 90} onClick={() => { setTotal(total - 148.75); setOrders(orders - 1); }}>Refund order</Button>
      </div>
    </div>
  );
}
```
