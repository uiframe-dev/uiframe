# Password field

A password input with a reveal toggle and a Caps Lock warning.

- Name: `password-field`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 7, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add password-field
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/password-field.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { PasswordField } from "@/components/uiframe/PasswordField";
```

## Props

```ts
type PasswordFieldProps =
  Omit<ComponentPropsWithRef<"input">, "type" | "value" | "defaultValue" | "onChange" | "children"> & {
    label: ReactNode;
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    /** Whether the characters are readable. */
    revealed?: boolean;
    defaultRevealed?: boolean;
    onRevealedChange?: (revealed: boolean) => void;
    hint?: ReactNode;
    error?: ReactNode;
    /** Confirms a good value, such as a repeated password that matches. An error wins over it. */
    success?: ReactNode;
    /** Built-in wording, for translation. */
    messages?: Partial<PasswordFieldMessages>;
  };

type PasswordFieldMessages = { show: string; hide: string; capsLock: string };
```

## Example

Runs as it is after `add password-field --example`, which also brings its stylesheet and sample data.

```tsx
import { useState, type FormEvent } from "react";
import { Button } from "@/components/uiframe/Button";
import { PasswordField } from "@/components/uiframe/PasswordField";
import css from "./PasswordField.module.css";

export default function PasswordFieldDemo() {
  const [current, setCurrent] = useState("meadow-lantern-42");
  const [again, setAgain] = useState("meadow-lantern-24");
  const [checked, setChecked] = useState(true);
  const differs = checked && again !== current;
  function submit(event: FormEvent) { event.preventDefault(); setChecked(true); }
  return (
    <form className={css.form} onSubmit={submit} autoComplete="off">
      <PasswordField label="New password" autoComplete="new-password" value={current} onChange={setCurrent}
        hint="Use the eye to check what you typed" />
      <PasswordField label="Repeat password" autoComplete="new-password" value={again}
        onChange={next => { setAgain(next); setChecked(false); }}
        error={differs ? "The two passwords are different" : undefined}
        success={checked && again ? "Both passwords match" : undefined} />
      <PasswordField label="Recovery phrase" defaultValue="not available" disabled />
      <Button type="submit">Check passwords</Button>
    </form>
  );
}
```
