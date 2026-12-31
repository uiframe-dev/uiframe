# Plan comparison

Weighs plans side by side with a billing switch, a feature table and a differences-only view.

- Name: `plan-comparison`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 13, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add plan-comparison
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/plan-comparison.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { PlanComparison } from "@/components/uiframe/PlanComparison";
```

## Props

```ts
type PlanComparisonProps = {
  /** Two to four plans, cheapest first. */
  plans: readonly PlanComparisonPlan[];
  features: readonly PlanComparisonFeature[];
  heading?: string;
  description?: ReactNode;
  /** ISO 4217 code. */
  currency?: string;
  locale?: string;
  /** Printed after each number. */
  unit?: string;
  billing?: PlanComparisonBilling;
  defaultBilling?: PlanComparisonBilling;
  onBillingChange?: (billing: PlanComparisonBilling) => void;
  /** The chosen plan id. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (planId: string | null) => void;
  /** Features shown before "Show all". */
  initialCount?: number;
  footnote?: ReactNode;
  className?: string;
};

type PlanComparisonPlan = {
  id: string;
  name: string;
  description?: string;
  /** Price per month under each billing period, or text such as "Custom". */
  price: Record<PlanComparisonBilling, number> | string;
  /** Short marker beside the name, for example "Suggested". Also gives the plan the primary button. */
  badge?: string;
  disabled?: boolean;
};

type PlanComparisonBilling = "monthly" | "yearly";

type PlanComparisonFeature = {
  id: string;
  label: string;
  icon?: ReactNode;
  /** By plan id: true or false for included or not, or the amount as text. A missing plan reads as not included. */
  values: Record<string, string | boolean>;
};
```

## Example

Runs as it is after `add plan-comparison --example`, which also brings its stylesheet and sample data.

```tsx
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Building03Icon, Clock01Icon, Download01Icon, Folder01Icon, LockKeyIcon, Mail01Icon, CheckListIcon, UserGroupIcon
} from "@hugeicons/core-free-icons";
import { PlanComparison } from "@/components/uiframe/PlanComparison";
import { glyph } from "@/components/uiframe/core";

const icon = (value: typeof Folder01Icon) => <HugeiconsIcon icon={value} {...glyph} />;

export default function PlanComparisonDemo() {
  return (
    <PlanComparison
      description="Example plans for a project tool."
      plans={[
        { id: "a", name: "Plan A", description: "For one small team", price: { monthly: 10, yearly: 8 } },
        { id: "b", name: "Plan B", description: "For several teams that work together", price: { monthly: 24, yearly: 18 }, badge: "Suggested" }
      ]}
      features={[
        { id: "projects", label: "Active projects", icon: icon(Folder01Icon), values: { a: "Unlimited", b: "Unlimited" } },
        { id: "spaces", label: "Shared workspaces", icon: icon(Building03Icon), values: { a: "1 workspace", b: "Unlimited" } },
        { id: "guests", label: "Guest reviewers", icon: icon(UserGroupIcon), values: { a: "5 per project", b: "Unlimited" } },
        { id: "history", label: "Version history", icon: icon(Clock01Icon), values: { a: "30 days", b: "1 year" } },
        { id: "approvals", label: "Approval steps", icon: icon(CheckListIcon), values: { a: false, b: true } },
        { id: "roles", label: "Custom roles", icon: icon(LockKeyIcon), values: { a: false, b: true } },
        { id: "exports", label: "File exports", icon: icon(Download01Icon), values: { a: true, b: true } },
        { id: "support", label: "Support", icon: icon(Mail01Icon), values: { a: "Email", b: "Priority email" } }
      ]}
      footnote="Example prices in USD"
    />
  );
}
```
