# Input

Takes a single line of text, with clear invalid, read-only and disabled states.

- Name: `input`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 5, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add input
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/input.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TextInput } from "@/components/uiframe/Field";
```

## Props

```ts
type TextInputProps = ComponentPropsWithRef<"input"> & { invalid?: boolean };
```

## Example

Runs as it is after `add input --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Field, TextInput } from "@/components/uiframe/Field";
import css from "./TextInput.module.css";

export default function TextInputDemo() {
  const [email, setEmail] = useState("dana@northfield");
  const [left, setLeft] = useState(true);
  const wrong = left && !!email && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email);
  const fault = /\s/.test(email) ? "Remove the space from the address" : "Enter a full address, such as dana@northfield.example";
  return (
    <div className={css.demo}>
      <Field label="Full name" hint="As it should appear on invoices.">
        <TextInput autoComplete="off" placeholder="Dana Whitlock" />
      </Field>
      <Field label="Work email" htmlFor="input-email" hint="We only use it for receipts."
        success={left && !!email && !wrong && "Looks right"} error={wrong ? fault : undefined}>
        <TextInput type="email" autoComplete="off" value={email} onBlur={() => setLeft(true)}
          onChange={event => { setEmail(event.target.value); if (!wrong) setLeft(false); }} />
      </Field>
      <Field label="Customer number" htmlFor="input-number" hint="Set when the record was created.">
        <TextInput readOnly value="C-20418" />
      </Field>
      <Field label="Discount code" disabled hint="Not available on this plan.">
        <TextInput placeholder="None" />
      </Field>
    </div>
  );
}
```
