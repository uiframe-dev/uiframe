# Password strength

A new-password field that scores the password on the device and checks off each rule while it is typed.

- Name: `password-strength`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add password-strength
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/password-strength.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { PasswordStrength } from "@/components/uiframe/PasswordStrength";
```

## Props

```ts
type PasswordStrengthProps = Omit<PasswordFieldProps, "onChange"> & {
  onChange?: (password: string, strength: PasswordStrengthResult) => void;
  /** Shortest password your server accepts. */
  minLength?: number;
  rules?: readonly PasswordStrengthRule[];
};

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

type PasswordStrengthResult = {
  level: PasswordStrengthLevel;
  /** "Weak", "Fair", "Good" or "Strong"; "Too short" under the minimum length, empty without a password. */
  label: string;
  /** Ids of the rules that pass. */
  met: string[];
  /** Why the level is held down, in words that can be shown as they are. */
  warning?: string;
  /** Why the level is higher than the checklist alone would give. */
  note?: string;
};

type PasswordStrengthLevel = 0 | 1 | 2 | 3 | 4;

type PasswordStrengthRule = { id: string; label: string; test: (password: string) => boolean };
```

## Example

Runs as it is after `add password-strength --example`, which also brings its stylesheet and sample data.

```tsx
import { useState, type FormEvent } from "react";
import { Button } from "@/components/uiframe/Button";
import { PasswordStrength, passwordStrengthScore } from "@/components/uiframe/PasswordStrength";
import css from "./PasswordStrength.module.css";

const tries = [["Common", "Password1!"], ["Short", "k7#Q"], ["Mixed", "Harbor72lamp"], ["Phrase", "quiet otters fold paper maps"]] as const;

export default function PasswordStrengthDemo() {
  const [password, setPassword] = useState("Harbor72lamp");
  const [saved, setSaved] = useState(false);
  const { level } = passwordStrengthScore(password);
  function change(next: string) {
    setPassword(next);
    setSaved(false);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (level >= 3) setSaved(true);
  }
  return (
    <form className={css.card} onSubmit={submit}>
      <PasswordStrength label="New password" value={password} onChange={change} />
      <div className={css.save}>
        <Button type="submit" disabled={level < 3}>Save password</Button>
        <p role="status">{saved ? "Password saved" : ""}</p>
      </div>
      <div className={css.tries}>
        <p>Try an example</p>
        {tries.map(([name, text]) => (
          <Button key={name} size="sm" variant="secondary" onClick={() => change(text)}>{name}</Button>
        ))}
      </div>
    </form>
  );
}
```
