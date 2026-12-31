# Select menu

Picks one value from a designed option list with icons, descriptions and groups.

- Name: `select`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add select
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/select.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SelectMenu } from "@/components/uiframe/SelectMenu";
```

## Props

```ts
type SelectMenuProps = {
  options: readonly SelectMenuChoice[];
  /** The chosen value; "" when nothing is chosen. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Draws the label, hint and error around the control. Leave it out to place the control in your own `Field`. */
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  size?: "sm" | "md";
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "data-autofocus"?: string | boolean;
};

type SelectMenuChoice = string | SelectMenuOption;

type SelectMenuOption = {
  value: string;
  label: string;
  /** Second line under the label. */
  description?: string;
  /** Leading 16px glyph or avatar. Decorative. */
  icon?: ReactNode;
  /** Extra words Combobox matches. */
  keywords?: readonly string[];
  /** Neighbouring options with the same group sit under one heading. */
  group?: string;
  disabled?: boolean;
};
```

## Example

Runs as it is after `add select --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { SelectMenu } from "@/components/uiframe/SelectMenu";
import css from "./SelectMenu.module.css";

const dot = (tone: string) => <span className={`${css.dot} ${css[tone]}`} />;
const statuses = [
  { value: "active", label: "Active", icon: dot("green") },
  { value: "trial", label: "Trial", icon: dot("amber") },
  { value: "overdue", label: "Payment overdue", icon: dot("red") },
  { value: "archived", label: "Archived", icon: dot("quiet") }
];
const roles = [
  { value: "viewer", label: "Viewer", description: "Can open records" },
  { value: "editor", label: "Editor", description: "Can open and change records" },
  { value: "admin", label: "Admin", description: "Can also manage people and billing" },
  { value: "owner", label: "Owner", description: "Transferred from workspace settings", disabled: true }
];
const zones = [
  { value: "lis", label: "Lisbon", group: "Europe" }, { value: "ber", label: "Berlin", group: "Europe" },
  { value: "ist", label: "Istanbul", group: "Europe" }, { value: "hel", label: "Helsinki", group: "Europe" },
  { value: "nyc", label: "New York", group: "Americas" }, { value: "chi", label: "Chicago", group: "Americas" },
  { value: "sao", label: "São Paulo", group: "Americas" }, { value: "tok", label: "Tokyo", group: "Asia and Pacific" },
  { value: "sin", label: "Singapore", group: "Asia and Pacific" }, { value: "syd", label: "Sydney", group: "Asia and Pacific" }
];

export default function SelectMenuDemo() {
  const [zone, setZone] = useState("");
  return (
    <div className={css.grid}>
      <SelectMenu label="Status" options={statuses} defaultValue="active" />
      <SelectMenu label="Role" options={roles} defaultValue="editor" hint="Applies the next time they sign in" />
      <SelectMenu label="Time zone" options={zones} value={zone} onChange={setZone} placeholder="Choose a city"
        error={zone ? undefined : "Choose a time zone to schedule reports"} />
      <SelectMenu label="Region" options={["Europe"]} defaultValue="Europe" disabled hint="Set when the workspace was created" />
    </div>
  );
}
```
