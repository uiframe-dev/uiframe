# Number field

A bounded number people can type, nudge, hold or drag, with its unit and limits in view.

- Name: `number-field`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add number-field
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/number-field.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { NumberField } from "@/components/uiframe/NumberField";
```

## Props

```ts
type NumberFieldProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Ten steps by default. */
  largeStep?: number;
  /** Text before the number, such as "$". */
  prefix?: NumberFieldAffix;
  /** Text after the number. A function can agree with it: n => n === 1 ? " seat" : " seats". */
  suffix?: NumberFieldAffix;
  /** Lets people drag the label sideways to change the value. */
  scrub?: boolean;
  /** Fixed by default so server and client print the same digits. */
  locale?: string;
  format?: Pick<Intl.NumberFormatOptions, "minimumFractionDigits" | "maximumFractionDigits" | "useGrouping">;
  size?: "sm" | "md" | "lg";
  /** Says which limit was met beside the control. On by default. */
  limitNote?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the plain number for form submission. */
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

type NumberFieldAffix = string | ((value: number) => string);
```

## Example

Runs as it is after `add number-field --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { NumberField } from "@/components/uiframe/NumberField";
import css from "./NumberField.module.css";

const euro = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });

export default function NumberFieldDemo() {
  const [seats, setSeats] = useState(8);
  const [price, setPrice] = useState(12.5);
  return (
    <div className={css.stage}>
      <div className={css.pair}>
        <NumberField label="Seats" value={seats} onChange={setSeats} min={1} max={12} suffix={n => n === 1 ? " seat" : " seats"} scrub
          hint="Drag the label or hold a button" />
        <NumberField label="Price per seat" value={price} onChange={setPrice} min={0} max={200} step={.5} prefix="€" format={{ minimumFractionDigits: 2 }} />
      </div>
      <div className={css.pair}>
        <NumberField label="Offset" size="sm" defaultValue={-4} min={-20} max={20} suffix=" °C" />
        <NumberField label="Included" size="sm" defaultValue={3} disabled suffix=" users" />
      </div>
      <div className={css.pair}>
        <NumberField label="Rows per export" size="lg" defaultValue={2500} min={100} max={100000} step={100} />
      </div>
      <p className={css.total}><span>Monthly total</span><strong>{euro.format(seats * price)}</strong></p>
    </div>
  );
}
```
