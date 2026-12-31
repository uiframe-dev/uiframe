# Onboarding checklist

Guides a new workspace through setup, one step at a time.

- Name: `onboarding-checklist`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add onboarding-checklist
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/onboarding-checklist.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { OnboardingChecklist } from "@/components/uiframe/OnboardingChecklist";
```

## Props

```ts
type OnboardingChecklistProps = {
  title: string;
  doneTitle?: string;
  steps: readonly OnboardingChecklistStep[];
  /** Ids of finished steps. */
  completed?: readonly string[];
  defaultCompleted?: readonly string[];
  onCompletedChange?: (completed: string[]) => void;
  /** Folds the card to its header. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
};

type OnboardingChecklistStep = {
  id: string;
  title: string;
  description?: ReactNode;
  actionLabel?: string;
  /** Runs the step. When it returns or resolves the step is checked; when it throws the step stays open and shows why. */
  onAction?: () => void | Promise<void>;
};
```

## Example

Runs as it is after `add onboarding-checklist --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef } from "react";
import { OnboardingChecklist } from "@/components/uiframe/OnboardingChecklist";
import css from "./OnboardingChecklist.module.css";

const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

export default function OnboardingChecklistDemo() {
  const tried = useRef(false);
  return (
    <div className={css.demo}>
      <OnboardingChecklist title="Set up your workspace" defaultCompleted={["name"]} steps={[
        { id: "name", title: "Name your workspace" },
        { id: "import", title: "Import your customers", description: "Upload a CSV, or start with ten sample records.", actionLabel: "Import file", onAction: () => wait(1200) },
        { id: "mail", title: "Connect your mailbox", description: "Replies then appear on the customer they belong to.", actionLabel: "Connect", onAction: async () => {
          await wait(900);
          if (!tried.current) { tried.current = true; throw new Error("The mailbox did not answer. Try again."); }
        } },
        { id: "team", title: "Invite a teammate", description: "They can view records until you give them more access.", actionLabel: "Send invite", onAction: () => wait(800) }
      ]} />
    </div>
  );
}
```
