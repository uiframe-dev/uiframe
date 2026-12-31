# Status dot

A small mark for presence or service health that gives every status its own shape as well as a colour.

- Name: `status-dot`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add status-dot
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/status-dot.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { StatusDot } from "@/components/uiframe/StatusDot";
```

## Props

```ts
type StatusDotProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** A preset, or any other word together with `label`, `tone` and `shape`. */
  status: StatusDotStatus | (string & {});
  label?: string;
  /** Shows the mark alone. The label is still read by assistive tech. */
  labelHidden?: boolean;
  tone?: StatusDotTone;
  shape?: StatusDotShape;
  /** A slow halo for something that is live right now. On by default for "online" only. */
  pulse?: boolean;
  size?: "sm" | "md" | "lg";
  /** Reads changes out politely. Use it on the one status that matters, not on every row. */
  announce?: boolean;
};

type StatusDotStatus = "online" | "busy" | "away" | "degraded" | "offline";

type StatusDotTone = "neutral" | "blue" | "green" | "amber" | "red";

type StatusDotShape = "dot" | "bar" | "moon" | "diamond" | "ring";
```

## Example

Runs as it is after `add status-dot --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { StatusDot } from "@/components/uiframe/StatusDot";
import css from "./StatusDot.module.css";

const choices = [
  { value: "online", label: "Online" }, { value: "busy", label: "Busy" },
  { value: "away", label: "Away" }, { value: "offline", label: "Offline" }
];

export default function StatusDotDemo() {
  const [mine, setMine] = useState("online");
  return (
    <div className={css.card}>
      <div className={css.mine}>
        <p>You appear as <StatusDot status={mine} label={mine === "busy" ? "Busy until 15:00" : undefined} announce /></p>
        <Segmented label="Your status" value={mine} onChange={setMine} options={choices} />
      </div>
      <ul className={css.list} role="list">
        <li>Order intake<StatusDot status="online" label="Working" pulse={false} size="sm" /></li>
        <li>Label printing<StatusDot status="degraded" label="Slower than usual" size="sm" /></li>
        <li>Carrier pickup<StatusDot status="maintenance" label="Planned work" tone="blue" shape="ring" size="sm" /></li>
        <li>Returns scanner<StatusDot status="offline" label="Not connected" size="sm" /></li>
      </ul>
    </div>
  );
}
```
