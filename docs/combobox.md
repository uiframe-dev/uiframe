# Combobox

Finds and picks one value from a long list by typing part of it.

- Name: `combobox`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add combobox
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/combobox.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Combobox } from "@/components/uiframe/Combobox";
```

## Props

```ts
type ComboboxProps = {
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
  /** Given, the host answers the search: `options` are shown as they come, without filtering here. */
  onSearch?: (text: string) => void;
  /** Results for the current text are on their way. */
  busy?: boolean;
  /** Shown when nothing matches. */
  empty?: ReactNode;
  /** Offers a button that empties the field. Default true. */
  clearable?: boolean;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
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

Runs as it is after `add combobox --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { Combobox } from "@/components/uiframe/Combobox";
import css from "./Combobox.module.css";

const countries = [
  "Argentina", "Australia", "Austria", "Belgium", "Brazil", "Canada", "Chile", "Denmark", "Estonia", "Finland", "France", "Germany",
  "Greece", "Iceland", "India", "Ireland", "Italy", "Japan", "Kenya", "Mexico", "Netherlands", "New Zealand", "Norway", "Poland",
  "Portugal", "Singapore", "South Korea", "Spain", "Sweden", "Switzerland", "Türkiye", "United Kingdom", "United States", "Uruguay"
];
const customers = [
  { value: "c-104", label: "Amara Osei", description: "amara@northfield.example" },
  { value: "c-117", label: "Daniel Ferreira", description: "daniel@harborline.example" },
  { value: "c-121", label: "Elif Demir", description: "elif@papertrail.example" },
  { value: "c-133", label: "Ingrid Solberg", description: "ingrid@fjordworks.example" },
  { value: "c-140", label: "Mateo Rojas", description: "mateo@altamar.example" },
  { value: "c-152", label: "Priya Raman", description: "priya@lanternlab.example" }
];

export default function ComboboxDemo() {
  // Stands in for a server that takes a moment to answer.
  const [found, setFound] = useState(customers);
  const [busy, setBusy] = useState(false);
  const [billing, setBilling] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function search(text: string) {
    window.clearTimeout(timer.current);
    setBusy(true);
    timer.current = window.setTimeout(() => {
      const words = text.trim().toLowerCase();
      setFound(customers.filter(item => `${item.label} ${item.description}`.toLowerCase().includes(words)));
      setBusy(false);
    }, 500);
  }
  return (
    <div className={css.grid}>
      <Combobox label="Country" options={countries} defaultValue="Portugal" />
      <Combobox label="Customer" options={found} onSearch={search} busy={busy} placeholder="Search by name or email"
        hint="Searches as you type" empty="No customer with that name or email" />
      <Combobox label="Billing country" options={countries} value={billing} onChange={setBilling} required
        error={billing ? undefined : "Choose a country to calculate tax"} />
      <Combobox label="Home market" options={countries} defaultValue="Norway" disabled />
    </div>
  );
}
```
