# Money input

A currency amount that groups digits as you type and stores exact minor units.

- Name: `money-input`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add money-input
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/money-input.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { MoneyInput } from "@/components/uiframe/MoneyInput";
```

## Props

```ts
type MoneyInputProps = {
  label: ReactNode;
  /** Amount in minor units (cents for USD, yen for JPY), so it never carries a floating point error. null is empty. */
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  /** ISO 4217 code. */
  currency?: string;
  defaultCurrency?: string;
  /** The major amount carries over when the currency changes: $12.50 becomes €12.50. */
  onCurrencyChange?: (currency: string) => void;
  /** Codes offered in the menu. One code shows as plain text. */
  currencies?: readonly string[];
  /** Limits in minor units. The maximum refuses typing past it, the minimum is checked on blur. */
  min?: number;
  max?: number;
  /** Buttons that add to the amount, in major units. */
  quickAdd?: readonly number[];
  /** Arrow key distance in minor units. One major unit by default. */
  step?: number;
  /** Fixed by default so server and client print the same digits. */
  locale?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the amount in minor units. */
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};
```

## Example

Runs as it is after `add money-input --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { MoneyInput } from "@/components/uiframe/MoneyInput";
import css from "./MoneyInput.module.css";

export default function MoneyInputDemo() {
  const [amount, setAmount] = useState<number | null>(124950);
  const [currency, setCurrency] = useState("USD");
  return (
    <div className={css.stage}>
      <MoneyInput label="Invoice amount" value={amount} onChange={setAmount} currency={currency} onCurrencyChange={setCurrency}
        min={currency === "JPY" ? 1 : 100} max={currency === "JPY" ? 5000 : 500000} />
      <MoneyInput label="Travel budget" defaultCurrency="EUR" currencies={["EUR"]} locale="de-DE" defaultValue={null} quickAdd={[]}
        hint="Grouping and symbol follow the locale" />
      <p className={css.stored}>Stored as {amount === null ? "empty" : `${amount} minor units`}, {currency}</p>
    </div>
  );
}
```
