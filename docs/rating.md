# Rating

Collects or shows a score in whole or half stars.

- Name: `rating`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add rating
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/rating.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Rating } from "@/components/uiframe/Rating";
```

## Props

```ts
type RatingProps = {
  /** Name of the rating, shown above the stars. */
  label: string;
  /** Keeps the name for assistive tech only. */
  hideLabel?: boolean;
  /** 0 means not rated. A read-only rating also draws fractions such as 4.3. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  max?: number;
  /** Lets people choose half stars. */
  half?: boolean;
  /** Pressing the chosen star again clears the rating. Default true. */
  clearable?: boolean;
  size?: "sm" | "md" | "lg";
  readOnly?: boolean;
  disabled?: boolean;
  /** Words for 1, 2, 3 … shown beside the stars. Without them it reads "4 of 5". */
  words?: readonly string[];
  /** Hides the text beside the stars. */
  hideValue?: boolean;
  hint?: ReactNode;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
};
```

## Example

Runs as it is after `add rating --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Rating } from "@/components/uiframe/Rating";
import css from "./Rating.module.css";

export default function RatingDemo() {
  const [score, setScore] = useState(4);
  return (
    <div className={css.card}>
      <Rating label="How was the support you got?" size="lg" value={score} onChange={setScore}
        words={["Poor", "Fair", "Good", "Great", "Excellent"]}
        hint={score ? "Press the same star again to clear it" : "Your answer goes to the team lead"} />
      <Rating label="Packaging" half defaultValue={3.5} />
      <div className={css.shown}>
        <Rating label="Average this month" size="sm" readOnly value={4.3} />
        <Rating label="Locked after review" size="sm" defaultValue={2} disabled />
      </div>
    </div>
  );
}
```
