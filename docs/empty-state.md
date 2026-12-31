# Empty state

Says why there is nothing to show and offers the next step.

- Name: `empty-state`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add empty-state
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/empty-state.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { StatePanel } from "@/components/uiframe/StatePanel";
```

## Props

```ts
type StatePanelProps = {
  /** Replaces the default glyph for the tone. Pass null for no icon. */
  icon?: ReactNode;
  tone?: StatePanelTone;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  size?: "md" | "sm";
  live?: "polite" | "assertive" | "off";
  /** Makes the panel a named region that screen readers can jump to. */
  label?: string;
  className?: string;
};

type StatePanelTone = "neutral" | "accent" | "warning" | "danger";
```

## Example

Runs as it is after `add empty-state --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon, UserMultipleIcon, WifiDisconnected01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { Segmented } from "@/components/uiframe/Field";
import { StatePanel, type StatePanelProps } from "@/components/uiframe/StatePanel";
import css from "./StatePanel.module.css";

const views = [{ value: "first", label: "First visit" }, { value: "none", label: "No results" }, { value: "error", label: "Error" }];

export default function StatePanelDemo() {
  const [view, setView] = useState("first");
  const icon = (shape: typeof Search01Icon) => <HugeiconsIcon icon={shape} size={20} strokeWidth={1.6} aria-hidden />;
  const card = useRef<HTMLDivElement>(null);
  // The pressed button leaves with its state, so focus moves to the panel instead of being lost.
  const go = (next: string) => () => { setView(next); card.current?.focus({ preventScroll: true }); };
  const states: Record<string, StatePanelProps> = {
    first: {
      icon: icon(UserMultipleIcon), tone: "accent", title: "No customers yet",
      description: "Add the first one by hand, or bring in a list you already have. Spreadsheets and contact exports both work.",
      actions: <><Button size="sm" onClick={go("none")}>Add customer</Button><Button size="sm" variant="secondary" onClick={go("error")}>Import a file</Button></>
    },
    none: {
      icon: icon(Search01Icon), title: "No matches for “harbour”", description: "Try a shorter search.",
      actions: <Button size="sm" variant="secondary" onClick={go("first")}>Clear search</Button>
    },
    error: {
      icon: icon(WifiDisconnected01Icon), tone: "danger", live: "assertive", title: "Customers could not be loaded",
      description: "The connection dropped. Nothing was changed.",
      actions: <Button size="sm" variant="secondary" onClick={go("first")}>Try again</Button>
    }
  };
  return (
    <div className={css.demo}>
      <Segmented label="Situation" value={view} onChange={setView} options={views} />
      {/* One panel for every situation, so it moves from state to state instead of being replaced. */}
      <div ref={card} tabIndex={-1} className={css.card}><StatePanel label="Customers" {...states[view]} /></div>
    </div>
  );
}
```
