# Tabs

Switches between peer views of the same subject.

- Name: `tabs`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add tabs
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/tabs.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Tabs } from "@/components/uiframe/Tabs";
```

## Props

```ts
type TabsProps = {
  items: readonly TabsItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible name of the tab strip. */
  label: string;
  variant?: "pill" | "line";
  /** Tabs share the full width equally. */
  stretch?: boolean;
  /** Keeps every panel in the document so its inputs and scroll position survive switching. */
  keepMounted?: boolean;
  /** Set it when you render the view yourself: the id of that element, so the active tab points at it. */
  panelId?: string;
  /** Ids for the tabs become `${tabIdPrefix}-${value}`, so your own panel can be labelled by the active tab. */
  tabIdPrefix?: string;
  className?: string;
};

type TabsItem = {
  value: string;
  label: ReactNode;
  /** The panel. Leave it out on every item to use the strip alone and render the view yourself. */
  content?: ReactNode;
  icon?: ReactNode;
  /** Quiet number after the label. */
  count?: number;
  disabled?: boolean;
};
```

## Example

Runs as it is after `add tabs --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Tabs } from "@/components/uiframe/Tabs";
import css from "./Tabs.module.css";

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function TabsDemo() {
  const [month, setMonth] = useState("March");
  return (
    <div className={css.stage}>
      <div className={css.card}>
        <Tabs
          label="Customer" defaultValue="overview"
          items={[
            { value: "overview", label: "Overview", content: <p className={css.copy}>Customer since 2021. Two contacts, one active contract that renews on 1&nbsp;September.</p> },
            { value: "orders", label: "Orders", count: 3, content: (
              <ul className={css.list}>
                {[["UF-20418", "€248.60"], ["UF-20377", "€96.00"], ["UF-20102", "€1,310.25"]].map(([id, total]) => <li key={id}><span>{id}</span><span>{total}</span></li>)}
              </ul>
            ) },
            { value: "notes", label: "Notes", content: <p className={css.copy}>Prefers a call before delivery. Ask for the site manager.</p> },
            { value: "audit", label: "Audit", disabled: true, content: null }
          ]}
        />
      </div>
      <Tabs variant="line" label="Month" value={month} onChange={setMonth} items={months.map(name => ({ value: name, label: name }))} />
      <p className={css.copy} role="status">Showing {month}</p>
    </div>
  );
}
```
