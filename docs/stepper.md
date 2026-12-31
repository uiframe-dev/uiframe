# Stepper

Shows where someone is in a fixed sequence of steps and lets them go back.

- Name: `stepper`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add stepper
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/stepper.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Stepper } from "@/components/uiframe/Stepper";
```

## Props

```ts
type StepperProps = {
  steps: readonly StepperStep[];
  /** Index of the step in progress. `steps.length` means everything is done. */
  current: number;
  /** Lets people go back to a finished step. Without it the stepper is read only. */
  onSelect?: (index: number) => void;
  orientation?: "horizontal" | "vertical";
  /** Shows descriptions on every step, or only on the one in progress. Errors always show. */
  details?: "all" | "current";
  /** Markers only, with the current step named underneath. Narrow horizontal steppers do this on their own. */
  compact?: boolean;
  label?: string;
  completeLabel?: string;
  className?: string;
};

type StepperStep = {
  id: string;
  label: string;
  description?: ReactNode;
  /** What went wrong in this step. Replaces the description and turns the marker into an alert. */
  error?: string;
};
```

## Example

Runs as it is after `add stepper --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Stepper } from "@/components/uiframe/Stepper";
import css from "./Stepper.module.css";

const steps = [
  { id: "file", label: "Upload", description: "customers.csv" },
  { id: "match", label: "Match columns", description: "8 of 8 matched" },
  { id: "review", label: "Review", description: "Check new records" },
  { id: "done", label: "Import", description: "Adds 412 rows" }
];

export default function StepperDemo() {
  const [step, setStep] = useState(2);
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <Stepper label="Import progress" steps={steps} current={step} onSelect={setStep} completeLabel="Import complete" />
        <div className={css.row}>
          <Button variant="secondary" size="sm" aria-disabled={step === 0 || undefined} onClick={() => setStep(Math.max(0, step - 1))}>Back</Button>
          <Button size="sm" onClick={() => setStep(step === 4 ? 0 : step + 1)}>{step === 4 ? "Start over" : step === 3 ? "Import" : "Continue"}</Button>
        </div>
      </div>
      <div className={css.card}>
        <Stepper orientation="vertical" label="Order status" current={2} steps={[
          { id: "paid", label: "Payment received", description: "2 June, 09:14" },
          { id: "packed", label: "Packed", description: "2 June, 15:40" },
          { id: "sent", label: "Out for delivery", error: "The address has no house number." },
          { id: "home", label: "Delivered" }
        ]} />
      </div>
    </div>
  );
}
```
