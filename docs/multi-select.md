# Multi-select

Picks several values from a list and sums them up as chips in one row.

- Name: `multi-select`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add multi-select
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/multi-select.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { MultiSelect } from "@/components/uiframe/MultiSelect";
```

## Props

```ts
type MultiSelectProps = {
  options: readonly SelectMenuChoice[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** Receives the chosen values in the order of `options`. */
  onChange?: (value: string[]) => void;
  /** Draws the label, hint and error around the control. Leave it out to place the control in your own `Field`. */
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  /** Chips shown before the rest become "+3". Default 2. */
  maxVisible?: number;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits one entry per chosen value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
  "aria-label"?: string;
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

Runs as it is after `add multi-select --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Field } from "@/components/uiframe/Field";
import { MultiSelect } from "@/components/uiframe/MultiSelect";
import css from "./MultiSelect.module.css";

const teams = ["Support", "Sales", "Finance", "Operations", "Engineering", "Design", "Legal"];
const events = [
  { value: "created", label: "Record created", group: "Records" },
  { value: "updated", label: "Record updated", group: "Records" },
  { value: "archived", label: "Record archived", group: "Records" },
  { value: "invited", label: "Person invited", group: "People" },
  { value: "removed", label: "Person removed", group: "People" },
  { value: "invoice", label: "Invoice paid", group: "Billing", disabled: true }
];

export default function MultiSelectDemo() {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <div className={css.grid}>
      <MultiSelect label="Teams with access" options={teams} defaultValue={["Support", "Sales", "Finance"]} hint="Admins always have access" />
      <MultiSelect label="Send a webhook when" options={events} value={chosen} onChange={setChosen} placeholder="Choose events" maxVisible={1}
        error={chosen.length ? undefined : "Choose at least one event"} />
      <MultiSelect label="Reviewers" options={["Amara Osei", "Daniel Ferreira", "Elif Demir", "Ingrid Solberg"]} maxVisible={1}
        defaultValue={["Amara Osei", "Elif Demir"]} />
      {/* Without a label of its own it takes the label, hint and state of the Field around it. */}
      <Field label="Regions" hint="Set by your plan" disabled>
        <MultiSelect options={["Europe", "Americas"]} defaultValue={["Europe"]} />
      </Field>
    </div>
  );
}
```
