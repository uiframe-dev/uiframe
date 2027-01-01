# Resizable panels

Panels that share a space, with dividers to drag or move from the keyboard.

- Name: `resizable-panels`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add resizable-panels
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/resizable-panels.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ResizablePanels } from "@/components/uiframe/ResizablePanels";
```

## Props

```ts
type ResizablePanelsProps = {
  panels: readonly ResizablePanelsPanel[];
  /** Accessible name of the group. */
  label: string;
  orientation?: "horizontal" | "vertical";
  /** Each panel's share in percent, once a resize has settled. */
  onChange?: (sizes: number[]) => void;
  className?: string;
};

type ResizablePanelsPanel = {
  id: string;
  /** Names the panel for its divider. */
  label: string;
  content: ReactNode;
  /** Starting share. Shares are relative; they need not add up to 100. */
  defaultSize?: number;
  /** Smallest size in px. */
  minSize?: number;
  /** Largest size in px. */
  maxSize?: number;
  /** Dragging well past the minimum, or Enter on the divider, folds the panel away. */
  collapsible?: boolean;
  defaultCollapsed?: boolean;
};
```

## Example

Runs as it is after `add resizable-panels --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { ResizablePanels } from "@/components/uiframe/ResizablePanels";
import css from "./ResizablePanels.module.css";

const cases = [
  ["Address change", "Mara Lindqvist", "The new address is Harbour Row, Unit 4. Please update the open order as well."],
  ["Invoice question", "Alder House", "We received two invoices for the same delivery. Which one should we pay?"],
  ["Return label", "Fenwick Library", "One box arrived damaged. Could you send a label for the return?"]
];

/** Whole shares that always total 100: the last one takes what the others leave. */
function shares(sizes: number[]) {
  const whole = sizes.slice(0, -1).map(size => Math.round(size));
  return [...whole, 100 - whole.reduce((sum, size) => sum + size, 0)].join(" / ");
}

export default function ResizablePanelsDemo() {
  const [open, setOpen] = useState(0);
  const [sizes, setSizes] = useState<number[]>([]);
  return (
    <div className={css.stage}>
      <div className={css.frame}>
        <ResizablePanels
          label="Cases" onChange={setSizes}
          panels={[
            { id: "list", label: "Case list", defaultSize: 42, minSize: 136, maxSize: 480, collapsible: true, content: (
              <ul className={css.list}>
                {cases.map(([title, from], index) => <li key={title}><button type="button" aria-current={open === index || undefined} onClick={() => setOpen(index)}><span>{title}</span><small>{from}</small></button></li>)}
              </ul>
            ) },
            { id: "case", label: "Case", defaultSize: 58, minSize: 140, content: (
              <article className={css.case}><h3>{cases[open][0]}</h3><small>{cases[open][1]}</small><p>{cases[open][2]}</p></article>
            ) }
          ]}
        />
      </div>
      <p className={css.hint}>{sizes.length ? `Split ${shares(sizes)}. ` : ""}Drag the divider, use the arrow keys, or press Enter to {sizes[0] === 0 ? "show" : "hide"} the list.</p>
    </div>
  );
}
```
