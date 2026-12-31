# Kbd

Draws keys and shortcuts as caps for the reader's platform, and presses them down as the keys are used.

- Name: `kbd`
- Tier: free, MIT licence
- Category: Data, component
- Packages: none beyond React 19
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add kbd
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/kbd.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Kbd } from "@/components/uiframe/Kbd";
```

## Props

```ts
type KbdProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** A shortcut, as "mod+shift+p" or ["mod", "enter"]. "mod" is Command on Apple devices and Ctrl elsewhere. */
  keys?: string | readonly string[];
  /** One custom cap, used when `keys` is not set. */
  children?: ReactNode;
  size?: "sm" | "md" | "lg";
  platform?: "auto" | KbdPlatform;
  /** Caps go down while their key is held anywhere on the page. */
  listen?: boolean;
  /** Holds every cap down, for example while the same action runs from a click. */
  pressed?: boolean;
  /** Runs when the exact shortcut is pressed while `listen` is on. The browser's own action is prevented. */
  onTrigger?: (event: KeyboardEvent) => void;
};

type KbdPlatform = "mac" | "pc";
```

## Example

Runs as it is after `add kbd --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Kbd } from "@/components/uiframe/Kbd";
import css from "./Kbd.module.css";

const shortcuts = [
  { name: "Duplicate row", keys: "mod+shift+d" },
  { name: "Next field", keys: "tab" },
  { name: "Move row up", keys: "alt+up" }
];

export default function KbdDemo() {
  const [saves, setSaves] = useState(0);
  const [down, setDown] = useState(false);
  function save() {
    setSaves(count => count + 1);
    setDown(true);
    window.setTimeout(() => setDown(false), 150);
  }
  return (
    <div className={css.card}>
      <div className={css.hero}>
        <Kbd keys="mod+s" size="lg" listen pressed={down} onTrigger={save} />
        <Button size="sm" variant="secondary" onClick={save}>Save draft</Button>
        <p role="status">{saves ? `Draft saved ${saves === 1 ? "once" : `${saves} times`}` : "Press the keys, or the button"}</p>
      </div>
      <ul className={css.list} role="list">
        {shortcuts.map(item => <li key={item.name}>{item.name}<Kbd keys={item.keys} listen /></li>)}
        <li>On a PC keyboard<Kbd keys="mod+shift+d" platform="pc" /></li>
      </ul>
      <p className={css.note}>Press <Kbd size="sm" keys="mod+enter" /> to send, or <Kbd size="sm">Esc</Kbd> to close without sending.</p>
    </div>
  );
}
```
