# Plan matrix

Every feature of every plan in folding groups, with plan names that stay in view and a switch that leaves only the differences.

- Name: `plan-matrix`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 12, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add plan-matrix
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/plan-matrix.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { PlanMatrix } from "@/components/uiframe/PlanMatrix";
```

## Props

```ts
type PlanMatrixProps = {
  /** Two to five plans, cheapest first. */
  plans: readonly PlanMatrixPlan[];
  groups: readonly PlanMatrixGroup[];
  /** Accessible name of the table. */
  label?: string;
  /** Folds away the rows that are the same in every plan. */
  differencesOnly?: boolean;
  defaultDifferencesOnly?: boolean;
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void;
  /** The plan shown when there is only room for one. Starts on the plan with a badge, or the first. */
  plan?: string;
  defaultPlan?: string;
  onPlanChange?: (id: string) => void;
  /** Height of a fixed site header, so the plan names stop below it: pixels, or a CSS length such as "var(--header)". */
  stickyTop?: number | string;
  /** No edge, radius or background, for use inside another surface. Set --plan-matrix-face to that surface's colour. */
  flush?: boolean;
  className?: string;
};

type PlanMatrixPlan = {
  id: string;
  name: string;
  /** Line under the name, such as "$24 per seat". */
  price?: ReactNode;
  /** Short word beside the name, such as "Suggested". The plan's column is tinted with it. */
  badge?: string;
  /** Stays in view with the plan names while the rows scroll. Usually a small button. */
  action?: ReactNode;
};

type PlanMatrixGroup = {
  id: string;
  label: string;
  rows: readonly PlanMatrixRow[];
  /** Groups start open unless this is false. */
  defaultOpen?: boolean;
};

type PlanMatrixRow = {
  id: string;
  label: string;
  hint?: ReactNode;
  /** By plan id. A missing plan counts as not included. */
  values: Readonly<Record<string, PlanMatrixValue>>;
};

type PlanMatrixValue = boolean | string;
```

## Example

Runs as it is after `add plan-matrix --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { PlanMatrix, type PlanMatrixGroup } from "@/components/uiframe/PlanMatrix";
import { glyph, VisuallyHidden } from "@/components/uiframe/core";
import css from "./PlanMatrix.module.css";

const plans = [
  { id: "solo", name: "Solo", price: "$0" },
  { id: "studio", name: "Studio", price: "$18 per seat", badge: "Suggested" },
  { id: "agency", name: "Agency", price: "$42 per seat" }
];
const groups: PlanMatrixGroup[] = [
  { id: "work", label: "Projects and files", rows: [
    { id: "projects", label: "Active projects", values: { solo: "3", studio: "Unlimited", agency: "Unlimited" } },
    { id: "storage", label: "File storage", values: { solo: "2 GB", studio: "200 GB", agency: "2 TB" } },
    { id: "comments", label: "Comments on files", values: { solo: true, studio: true, agency: true } },
    { id: "history", label: "Version history", hint: "Restore any earlier file", values: { solo: "7 days", studio: "1 year", agency: "Forever" } }
  ] },
  { id: "clients", label: "Client work", rows: [
    { id: "guests", label: "Guest reviewers", values: { solo: false, studio: "10 per project", agency: "Unlimited" } },
    { id: "approvals", label: "Approval steps", hint: "Sign off before delivery", values: { solo: false, studio: true, agency: true } },
    { id: "portal", label: "Branded client portal", values: { solo: false, studio: false, agency: true } }
  ] },
  { id: "basics", label: "In every plan", rows: [
    { id: "apps", label: "Desktop and phone apps", values: { solo: true, studio: true, agency: true } },
    { id: "export", label: "Export as PDF and CSV", values: { solo: true, studio: true, agency: true } }
  ] },
  { id: "admin", label: "Security and support", defaultOpen: false, rows: [
    { id: "twofactor", label: "Two-step sign-in", values: { solo: true, studio: true, agency: true } },
    { id: "roles", label: "Custom roles", values: { solo: false, studio: false, agency: true } },
    { id: "log", label: "Activity log", values: { solo: false, studio: "30 days", agency: "1 year" } },
    { id: "support", label: "Support", values: { solo: "Email", studio: "Email", agency: "Email and chat" } }
  ] }
];

export default function PlanMatrixDemo() {
  const [picked, setPicked] = useState("solo");
  return (
    <div className={css.frame}>
      <PlanMatrix label="Compare example plans" stickyTop="var(--site-header)" groups={groups}
        plans={plans.map(plan => ({
          ...plan,
          action: (
            <Button size="sm" variant={plan.badge && plan.id !== picked ? "primary" : "secondary"} className={css.pick}
              aria-pressed={plan.id === picked} onClick={() => setPicked(plan.id)}>
              {plan.id === picked && <HugeiconsIcon icon={Tick02Icon} {...glyph} />}
              <span>{plan.id === picked ? "Chosen" : "Choose"}<VisuallyHidden> {plan.name}</VisuallyHidden></span>
            </Button>
          )
        }))} />
      <p className={css.note}>Example plans for an invented design tool.</p>
    </div>
  );
}
```
