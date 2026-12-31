# Billing toggle

Switches a price list between billing periods and shows what the longer one saves.

- Name: `billing-toggle`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add billing-toggle
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/billing-toggle.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { BillingToggle } from "@/components/uiframe/BillingToggle";
```

## Props

```ts
type BillingToggleProps = {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  options?: readonly BillingToggleOption[];
  /** Accessible name of the group. */
  label?: string;
  size?: "md" | "lg";
  disabled?: boolean;
  className?: string;
};

type BillingToggleOption = {
  value: string;
  label: string;
  /** Short savings note, such as "Save 20%". */
  badge?: string;
  /** Replaces the note once this option is chosen, such as "You save $48". */
  activeBadge?: string;
};
```

## Example

Runs as it is after `add billing-toggle --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { BillingToggle, BillingTogglePrice } from "@/components/uiframe/BillingToggle";
import { Button } from "@/components/uiframe/Button";
import css from "./BillingToggle.module.css";

const plans = [
  { name: "Studio", note: "For one team and its clients", monthly: 20, yearly: 16 },
  { name: "Agency", note: "For several teams with shared billing", monthly: 48, yearly: 38 }
];

export default function BillingToggleDemo() {
  const [period, setPeriod] = useState("yearly");
  const yearly = period === "yearly";
  return (
    <div className={css.stack}>
      <BillingToggle size="lg" value={period} onChange={setPeriod} options={[
        { value: "monthly", label: "Monthly" },
        { value: "yearly", label: "Yearly", badge: "Save 20%", activeBadge: "20% saved" }
      ]} />
      <div className={css.plans}>
        {plans.map((plan, index) => (
          <section key={plan.name} className={css.plan}>
            <h3>{plan.name}</h3>
            <p>{plan.note}</p>
            <BillingTogglePrice amount={yearly ? plan.yearly : plan.monthly} was={yearly ? plan.monthly : undefined}
              period={yearly ? "a month, billed yearly" : "a month"} />
            <Button variant={index ? "secondary" : "primary"}>Choose {plan.name}</Button>
          </section>
        ))}
      </div>
      <div className={css.row}>
        <BillingToggle label="Licence length" defaultValue="year" options={[
          { value: "quarter", label: "Quarter" }, { value: "year", label: "Year" }, { value: "forever", label: "Lifetime" }
        ]} />
        <BillingToggle label="Billing period, locked" disabled defaultValue="monthly" />
      </div>
    </div>
  );
}
```
