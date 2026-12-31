# Phone input

A phone number field with a searchable country list, live spacing and an international value to store.

- Name: `phone-input`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 7, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add phone-input
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/phone-input.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { PhoneInput } from "@/components/uiframe/PhoneInput";
```

## Props

```ts
type PhoneInputProps = {
  label: ReactNode;
  /** E.164, such as "+14155550132". Empty string when there are no digits. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, details: PhoneInputDetails) => void;
  /** ISO code used until someone picks a country or enters an international number. */
  defaultCountry?: string;
  onCountryChange?: (iso: string) => void;
  /** Limits the picker to these ISO codes. */
  countries?: readonly string[];
  /** Pinned above the full list. */
  suggested?: readonly string[];
  hint?: ReactNode;
  error?: ReactNode;
  /** Checks the length on blur and explains a number that is too short or too long. */
  validate?: boolean;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the E.164 number. */
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

type PhoneInputDetails = {
  country: PhoneInputCountry;
  /** The international form for display, e.g. "+44 7400 123456". */
  formatted: string;
  /** True when the number has a length this country uses. It does not prove the number exists. */
  complete: boolean;
};

type PhoneInputCountry = {
  name: string;
  /** ISO 3166-1 alpha-2 code. */
  iso: string;
  /** Calling code without the plus. */
  dial: string;
  /** How national digits are spaced; each # is a digit. */
  pattern: string;
  /** Fewest and most national digits, without the trunk prefix. */
  min: number;
  max: number;
  /** Digit people dial before the number at home, dropped in the international form. */
  trunk: string;
};
```

## Example

Runs as it is after `add phone-input --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { PhoneInput, phoneInputFormat } from "@/components/uiframe/PhoneInput";
import css from "./PhoneInput.module.css";

export default function PhoneInputDemo() {
  const [phone, setPhone] = useState("+442079460182");
  const [complete, setComplete] = useState(true);
  return (
    <div className={css.stage}>
      <PhoneInput label="Contact number" value={phone} suggested={["GB", "IE", "US"]}
        onChange={(next, details) => { setPhone(next); setComplete(details.complete); }}
        hint={complete ? `Saved as ${phone}, shown as ${phoneInputFormat(phone)}` : "Paste an international number and the country follows"} />
      <PhoneInput label="Backup number" defaultCountry="TR" hint="Optional" />
      <PhoneInput label="Office line" defaultValue="+14155550132" error="This number is already on another contact" />
      <PhoneInput label="Account number on file" defaultValue="+33199005512" disabled />
    </div>
  );
}
```
