# Text shimmer

Passes a soft light over a status line while work is going on.

- Name: `text-shimmer`
- Tier: free, MIT licence
- Category: Text, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add text-shimmer
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/text-shimmer.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TextShimmer } from "@/components/uiframe/TextShimmer";
```

## Props

```ts
type TextShimmerProps = {
  /** The status line. Keep it short; a new value fades in while the width glides. */
  children: string;
  /** True while work is going on. False lets the light fade and the text settle to its full colour. */
  active?: boolean;
  /** Seconds the light takes to cross the text. */
  duration?: number;
  as?: "span" | "p" | "div" | "strong" | "h2" | "h3" | "h4";
  /** Reads each new status to screen readers, politely. */
  announce?: boolean;
  className?: string;
  id?: string;
};
```

## Example

Runs as it is after `add text-shimmer --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { TextShimmer } from "@/components/uiframe/TextShimmer";
import css from "./TextShimmer.module.css";

const steps = ["Reading 318 rows", "Matching names", "Checking for duplicates", "Import ready to review"];

export default function TextShimmerDemo() {
  const [step, setStep] = useState(0);
  const done = step === steps.length - 1;
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setStep(step + 1), 2800);
    return () => clearTimeout(timer);
  }, [step, done]);

  return (
    <div className={css.demo}>
      <div className={css.card}>
        <span className={css.icon} data-done={done || undefined}>
          <HugeiconsIcon icon={done ? CheckmarkCircle02Icon : Loading03Icon} size={18} strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <TextShimmer as="p" className={css.line} active={!done} announce>{steps[step]}</TextShimmer>
          <p className={css.file}>customers-march.csv</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setStep(done ? 0 : steps.length - 1)}>
          {done ? "Run again" : "Finish now"}
        </Button>
      </div>
      <TextShimmer as="h3" className={css.large} duration={2.4} active={!done}>{done ? "Your import is ready" : "Preparing your import"}</TextShimmer>
    </div>
  );
}
```
