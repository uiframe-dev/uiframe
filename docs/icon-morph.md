# Icon morph

Eight two-state icons that change shape instead of swapping, for buttons that flip between two meanings.

- Name: `icon-morph`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add icon-morph
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/icon-morph.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { IconMorph } from "@/components/uiframe/IconMorph";
```

## Props

```ts
type IconMorphProps = Omit<SVGProps<SVGSVGElement>, "ref" | "children" | "name"> & {
  name: IconMorphName;
  /** The second face: close, pause, check, moon, turned, bell on, liked. */
  active?: boolean;
  size?: number;
  strokeWidth?: number;
  /** Degrees the chevron turns: 180 flips it, 90 suits a tree or accordion row that rests pointing right. */
  turn?: number;
  /** Where the chevron points at rest. */
  pointing?: "down" | "right";
};

type IconMorphName = "menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart";
```

## Example

Runs as it is after `add icon-morph --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { IconMorph, type IconMorphName } from "@/components/uiframe/IconMorph";
import css from "./IconMorph.module.css";

const icons: { name: IconMorphName; off: string; on: string }[] = [
  { name: "menu", off: "Open menu", on: "Close menu" },
  { name: "play", off: "Play", on: "Pause" },
  { name: "plus", off: "Add", on: "Added" },
  { name: "copy", off: "Copy", on: "Copied" },
  { name: "theme", off: "Light", on: "Dark" },
  { name: "chevron", off: "Show more", on: "Show less" },
  { name: "bell", off: "Muted", on: "Notifying" },
  { name: "heart", off: "Like", on: "Liked" }
];

export default function IconMorphDemo() {
  const [on, setOn] = useState<IconMorphName[]>(["bell"]);
  const [open, setOpen] = useState(false);
  const toggle = (name: IconMorphName) => setOn(now => now.includes(name) ? now.filter(item => item !== name) : [...now, name]);
  return (
    <div className={css.wrap}>
      <div className={css.grid}>
        {icons.map(({ name, off, on: active }) => {
          const lit = on.includes(name);
          return (
            <button key={name} type="button" className={css.cell} onClick={() => toggle(name)}>
              <IconMorph name={name} active={lit} size={24} />
              <span className={css.label}>{lit ? active : off}</span>
            </button>
          );
        })}
      </div>
      <div className={css.foot}>
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          <IconMorph name="chevron" pointing="right" turn={90} active={open} />
          Archived projects
        </Button>
        <Button variant="secondary" onClick={() => setOn(on.length ? [] : icons.map(item => item.name))}>{on.length ? "Reset all" : "Switch all"}</Button>
      </div>
    </div>
  );
}
```
