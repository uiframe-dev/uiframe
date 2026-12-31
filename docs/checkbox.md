# Checkbox

Turns one independent choice on or off, or shows that only part of a set is selected.

- Name: `checkbox`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add checkbox
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/checkbox.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Checkbox } from "@/components/uiframe/Checkbox";
```

## Props

```ts
type CheckboxProps = Omit<
  ComponentPropsWithRef<"input">, "type" | "checked" | "defaultChecked" | "onChange" | "size" | "children"
```

## Example

Runs as it is after `add checkbox --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Checkbox } from "@/components/uiframe/Checkbox";
import css from "./Checkbox.module.css";

const columns = [
  { key: "contact", label: "Contact details", description: "Name, email and phone number" },
  { key: "orders", label: "Order history", description: "Every order with its status and total" },
  { key: "notes", label: "Internal notes", description: "Only visible to your team" }
];

export default function CheckboxDemo() {
  const [picked, setPicked] = useState<string[]>(["contact", "orders"]);
  const [share, setShare] = useState(false);
  const all = picked.length === columns.length;
  const blocked = share && picked.includes("notes");
  return (
    <div className={css.card}>
      <div className={css.head}>
        <Checkbox label="Include in export" checked={all} indeterminate={picked.length > 0 && !all}
          onChange={() => setPicked(all ? [] : columns.map(column => column.key))} />
      </div>
      <div className={css.list}>
        {columns.map(column => (
          <Checkbox key={column.key} label={column.label} description={column.description} checked={picked.includes(column.key)}
            onChange={on => setPicked(on ? [...picked, column.key] : picked.filter(key => key !== column.key))} />
        ))}
        <Checkbox label="Payment details" description="Needs the billing role" disabled />
      </div>
      <div className={css.foot}>
        <Checkbox label="I may share this file outside the team" checked={share} onChange={setShare} invalid={blocked}
          description={blocked ? "Internal notes cannot leave the team. Leave them out or keep the file inside." : "Adds a public link to the export"} />
      </div>
    </div>
  );
}
```
