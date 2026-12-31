# Switch

Turns a setting on or off with immediate effect.

- Name: `switch`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: none beyond React 19
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add switch
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/switch.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Switch } from "@/components/uiframe/Switch";
```

## Props

```ts
type SwitchProps = Omit<
  ComponentPropsWithRef<"input">, "type" | "role" | "checked" | "defaultChecked" | "onChange" | "size" | "children"
```

## Example

Runs as it is after `add switch --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Switch } from "@/components/uiframe/Switch";
import css from "./Switch.module.css";

export default function SwitchDemo() {
  const [email, setEmail] = useState(true);
  const [digest, setDigest] = useState(false);
  return (
    <div className={css.card}>
      <div className={css.row}>
        <Switch side="end" label="Email notifications" description="When someone assigns a record to you" checked={email} onChange={setEmail} />
      </div>
      <div className={css.row}>
        <Switch side="end" label="Weekly digest" description={email ? "A summary every Monday at 9:00" : "Turn on email notifications first"}
          checked={email && digest} disabled={!email} onChange={setDigest} />
      </div>
      <div className={css.row}>
        <Switch side="end" label="Show archived customers" defaultChecked />
      </div>
      <div className={css.row}>
        <Switch side="end" label="Two-step sign-in" description="Required by your workspace" checked disabled />
      </div>
    </div>
  );
}
```
