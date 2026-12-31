# Popover

A small anchored panel for settings, filters and short forms that do not block the page.

- Name: `popover`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `motion@^15.0.3`
- Files: 5, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add popover
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/popover.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Popover } from "@/components/uiframe/Popover";
```

## Props

```ts
type PopoverProps = {
  /** The control that opens the panel. It receives the click handler, the ref and the ARIA state. */
  trigger?: ReactElement;
  /** Places the panel next to another element when there is no `trigger`. */
  anchor?: RefObject<HTMLElement | null>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown at the top of the panel and used as its accessible name. */
  title?: ReactNode;
  description?: ReactNode;
  /** Accessible name when there is no visible title. */
  label?: string;
  side?: Side;
  align?: Align;
  gap?: number;
  /** Makes the panel exactly as wide as its trigger. */
  matchWidth?: boolean;
  /** Removes the inner padding, for lists and other content that reaches the edge. */
  flush?: boolean;
  /** Content, or a function that receives `close`. */
  children?: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
};

type Side = "top" | "bottom" | "left" | "right";

type Align = "start" | "center" | "end";
```

## Example

Runs as it is after `add popover --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Field, Select, TextInput } from "@/components/uiframe/Field";
import { Popover } from "@/components/uiframe/Popover";
import css from "./Popover.module.css";

const all = ["Name", "Email", "Plan", "Owner", "Last seen"];

export default function PopoverDemo() {
  const [columns, setColumns] = useState(["Name", "Email", "Plan"]);
  const [range, setRange] = useState("30");
  return (
    <div className={css.row}>
      <Popover trigger={<Button variant="secondary">Columns ({columns.length})</Button>} title="Visible columns">
        <div className={css.list}>
          {all.map(name => (
            <label key={name}>
              <input
                type="checkbox" checked={columns.includes(name)} disabled={name === "Name"}
                onChange={event => setColumns(event.target.checked ? [...columns, name] : columns.filter(other => other !== name))}
              />
              {name}
            </label>
          ))}
        </div>
      </Popover>
      <Popover
        trigger={<Button variant="secondary">Filter activity</Button>} align="center"
        title="Filter activity" description="Applies to this view only."
      >
        {close => (
          <form className={css.form} onSubmit={event => { event.preventDefault(); close(); }}>
            <Field label="Period" htmlFor="pop-range">
              <Select id="pop-range" value={range} onChange={event => setRange(event.target.value)} options={[{ value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }, { value: "90", label: "Last 90 days" }]} />
            </Field>
            <Field label="Person" htmlFor="pop-person"><TextInput id="pop-person" placeholder="Anyone" /></Field>
            <div className={css.end}>
              <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
              <Button size="sm" type="submit">Apply</Button>
            </div>
          </form>
        )}
      </Popover>
      <Popover trigger={<Button variant="ghost">What is a seat?</Button>} side="top" align="end" label="What is a seat">
        A seat is one person who can edit. Viewers are free and do not count.
      </Popover>
    </div>
  );
}
```
