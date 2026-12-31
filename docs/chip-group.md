# Chip group

Narrows a list with filter chips that fold away when there are many.

- Name: `chip-group`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add chip-group
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/chip-group.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ChipGroup } from "@/components/uiframe/ChipGroup";
```

## Props

```ts
type ChipGroupProps = {
  options: readonly (string | ChipGroupOption)[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  /** Receives the chosen values in the order of `options`. */
  onChange?: (value: string[]) => void;
  /** Accessible name of the group, such as "Topics". */
  label: string;
  /** Several chips at once (default), or one. A chosen chip can always be cleared by pressing it again. */
  multiple?: boolean;
  /** Chips shown before the rest fold behind "+3 more". Chosen chips never fold away. */
  maxVisible?: number;
  disabled?: boolean;
  className?: string;
};

type ChipGroupOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** How many results this choice covers. */
  count?: number;
  disabled?: boolean;
};
```

## Example

Runs as it is after `add chip-group --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { ChipGroup } from "@/components/uiframe/ChipGroup";
import css from "./ChipGroup.module.css";

const topics = [
  { value: "billing", label: "Billing", count: 48 }, { value: "delivery", label: "Delivery", count: 31 },
  { value: "returns", label: "Returns", count: 22 }, { value: "account", label: "Account access", count: 17 },
  { value: "quality", label: "Product quality", count: 14 }, { value: "warranty", label: "Warranty", count: 9 },
  { value: "invoices", label: "Invoices", count: 8 }, { value: "feedback", label: "Feedback", count: 5 },
  { value: "partners", label: "Partners", count: 3 }
];

export default function ChipGroupDemo() {
  const [chosen, setChosen] = useState<string[]>(["delivery"]);
  const total = topics.filter(topic => !chosen.length || chosen.includes(topic.value)).reduce((sum, topic) => sum + topic.count, 0);
  return (
    <div className={css.card}>
      <div className={css.block}>
        <p className={css.title}>Topics</p>
        <ChipGroup label="Topics" options={topics} value={chosen} onChange={setChosen} maxVisible={5} />
        <p className={css.note} role="status">{total} open tickets</p>
      </div>
      <div className={css.block}>
        <p className={css.title}>Priority</p>
        <ChipGroup label="Priority" multiple={false} defaultValue={["High"]}
          options={["Urgent", "High", "Normal", { value: "Low", label: "Low", disabled: true }]} />
      </div>
    </div>
  );
}
```
