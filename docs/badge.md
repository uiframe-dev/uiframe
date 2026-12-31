# Badge

Labels a record with a short status or category, and updates in place when it changes.

- Name: `badge`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add badge
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/badge.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Badge } from "@/components/uiframe/Badge";
```

## Props

```ts
type BadgeProps = Omit<ComponentPropsWithRef<"span">, "color" | "children"> & {
  /** What the label means. Use it for status. */
  tone?: BadgeTone;
  /** A categorical colour for labels without a status, such as teams or tags. Replaces the tone. */
  color?: BadgeColor;
  /** 20, 24 or 28px tall. */
  size?: BadgeSize;
  dot?: boolean;
  /** Sits before the label and is scaled to the size. Replaces the dot. Decorative: the label carries the meaning. */
  icon?: ReactNode;
  /** Drops the hairline edge. */
  borderless?: boolean;
  shape?: "pill" | "square";
  /** Adds a remove button. The list of badges is yours: take this one out, and move focus to a neighbour. */
  onRemove?: () => void;
  /** Accessible name of the remove button. Needed when the label is not plain text. */
  removeLabel?: string;
  children: ReactNode;
};

type BadgeTone = "neutral" | "blue" | "green" | "amber" | "red";

type BadgeColor = "teal" | "sky" | "violet" | "orchid" | "rose" | "amber";

type BadgeSize = "sm" | "md" | "lg";
```

## Example

Runs as it is after `add badge --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, Clock01Icon, PencilEdit01Icon, Tag01Icon } from "@hugeicons/core-free-icons";
import { Badge, type BadgeColor, type BadgeTone } from "@/components/uiframe/Badge";
import { Button } from "@/components/uiframe/Button";
import css from "./Badge.module.css";

const steps: { label: string; tone: BadgeTone; icon: typeof Tag01Icon }[] = [
  { label: "Draft", tone: "neutral", icon: PencilEdit01Icon }, { label: "In review", tone: "amber", icon: Clock01Icon }, { label: "Live", tone: "green", icon: CheckmarkCircle02Icon }
];
const allFilters = ["Unpaid", "Over $500", "Added this week"];
const teams: { label: string; color: BadgeColor }[] = [
  { label: "Research", color: "teal" }, { label: "Platform", color: "sky" }, { label: "Design", color: "violet" },
  { label: "Growth", color: "orchid" }, { label: "Support", color: "rose" }, { label: "Finance", color: "amber" }
];
const icon = (shape: typeof Tag01Icon) => <HugeiconsIcon icon={shape} strokeWidth={1.6} aria-hidden />;
const deploys: { name: string; note: string; label: string; tone: BadgeTone }[] = [
  { name: "Customer import", note: "Finished in 42 seconds", label: "Complete", tone: "green" },
  { name: "Invoice export", note: "File 3 of 8", label: "Running", tone: "blue" },
  { name: "Contact sync", note: "Sign in again to continue", label: "Needs action", tone: "amber" },
  { name: "Archive cleanup", note: "Stopped after two tries", label: "Failed", tone: "red" }
];

export default function BadgeDemo() {
  const [step, setStep] = useState(0);
  const [filters, setFilters] = useState(allFilters);
  const row = useRef<HTMLDivElement>(null);
  function remove(name: string) {
    // The button leaves with its badge, so focus moves to the next one, or to Reset.
    const buttons = Array.from(row.current?.querySelectorAll("button") ?? []);
    (buttons[filters.indexOf(name) + 1] ?? buttons[0])?.focus();
    setFilters(filters.filter(item => item !== name));
  }
  return (
    <div className={css.demo}>
      <div className={css.row}>
        <Badge>Neutral</Badge><Badge tone="blue">Info</Badge><Badge tone="green">Success</Badge>
        <Badge tone="amber">Warning</Badge><Badge tone="red">Danger</Badge>
      </div>
      <div className={css.row}>
        {teams.map(team => <Badge key={team.label} color={team.color} borderless shape="square">{team.label}</Badge>)}
      </div>
      <div className={css.row}>
        <Badge size="sm" tone="green" icon={icon(CheckmarkCircle02Icon)}>Paid</Badge>
        <Badge tone="amber" icon={icon(Clock01Icon)}>Due in 3 days</Badge>
        <Badge size="lg" color="sky" icon={icon(Tag01Icon)}>Wholesale</Badge>
      </div>
      <div ref={row} className={css.row} role="group" aria-label="Filters">
        {filters.map(name => <Badge key={name} tone="blue" onRemove={() => remove(name)}>{name}</Badge>)}
        <Button variant="ghost" size="sm" aria-disabled={filters.length === allFilters.length || undefined} onClick={() => setFilters(allFilters)}>Reset filters</Button>
      </div>
      <ul className={css.list}>
        {deploys.map(item => (
          <li key={item.name}>
            <div><b>{item.name}</b><span>{item.note}</span></div>
            <Badge tone={item.tone} dot>{item.label}</Badge>
          </li>
        ))}
        <li>
          <div><b>Spring price list</b><span>Change its status to see the badge update</span></div>
          <span className={css.change}>
            <span role="status"><Badge tone={steps[step].tone} icon={icon(steps[step].icon)}>{steps[step].label}</Badge></span>
            <Button variant="secondary" size="sm" onClick={() => setStep((step + 1) % steps.length)}>Next</Button>
          </span>
        </li>
      </ul>
    </div>
  );
}
```
