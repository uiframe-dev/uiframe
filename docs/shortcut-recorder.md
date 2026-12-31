# Shortcut recorder

Records a key combination, warns when it is already taken, and lists every shortcut in a searchable sheet.

- Name: `shortcut-recorder`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 11, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add shortcut-recorder
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/shortcut-recorder.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ShortcutRecorder } from "@/components/uiframe/ShortcutRecorder";
```

## Props

```ts
type ShortcutRecorderProps = {
  label: string;
  /** A shortcut such as "mod+shift+k". "mod" is Command on Apple devices and Ctrl elsewhere. null is empty. */
  value?: string | null;
  defaultValue?: string | null;
  /** `replaced` is the action the shortcut was taken from, so the host can unbind it. */
  onChange?: (value: string | null, details: { replaced?: ShortcutRecorderBinding }) => void;
  /** What the reset button restores. Defaults to `defaultValue`. */
  resetValue?: string | null;
  /** Shortcuts already in use. Recording one asks before taking it. */
  bindings?: readonly ShortcutRecorderBinding[];
  /** Also warns about combinations the browser usually keeps for itself. */
  warnReserved?: boolean;
  /** Asks for Command, Control or Option. Function keys never need one. */
  requireModifier?: boolean;
  platform?: "auto" | KbdPlatform;
  placeholder?: string;
  hint?: ReactNode;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the shortcut. */
  name?: string;
  className?: string;
};

type ShortcutRecorderBinding = { shortcut: string; label: string };

type KbdPlatform = "mac" | "pc";
```

## Example

Runs as it is after `add shortcut-recorder --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { ShortcutRecorder, ShortcutRecorderList, type ShortcutRecorderBinding } from "@/components/uiframe/ShortcutRecorder";
import css from "./ShortcutRecorder.module.css";

const fixed = [
  { label: "Next record", shortcut: "alt+down" }, { label: "Previous record", shortcut: "alt+up" }, { label: "Close panel", shortcut: "esc" }
];
const defaults: Record<string, string> = { "Open search": "mod+k", "New record": "mod+shift+e", "Save changes": "mod+s" };

export default function ShortcutRecorderDemo() {
  const [keys, setKeys] = useState<Record<string, string | null>>({ ...defaults, "New record": null });
  const all: ShortcutRecorderBinding[] = Object.entries(keys).flatMap(([label, shortcut]) => shortcut ? [{ label, shortcut }] : []);
  return (
    <div className={css.stage}>
      <div className={css.fields}>
        {Object.keys(defaults).map(label => (
          <ShortcutRecorder key={label} label={label} value={keys[label]} resetValue={defaults[label]}
            bindings={[...all, ...fixed].filter(item => item.label !== label)}
            hint={label === "New record" ? "Try a combination that is taken" : undefined}
            onChange={(next, { replaced }) => setKeys(old => ({ ...old, ...(replaced && replaced.label in old ? { [replaced.label]: null } : {}), [label]: next }))} />
        ))}
        <ShortcutRecorder label="Lock workspace" defaultValue="mod+ctrl+q" disabled />
      </div>
      <div className={css.sheet}>
        <ShortcutRecorderList groups={[{ label: "Actions", items: all }, { label: "Moving around", items: fixed }]} />
      </div>
    </div>
  );
}
```
