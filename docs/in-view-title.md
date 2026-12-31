# In-view title

Reveals a section title the first time it scrolls into view, in one of five styles.

- Name: `in-view-title`
- Tier: free, MIT licence
- Category: Text, component
- Packages: none beyond React 19
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add in-view-title
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/in-view-title.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { InViewTitle } from "@/components/uiframe/InViewTitle";
```

## Props

```ts
type InViewTitleProps = {
  text: string;
  /** blur suits most titles; word and line rise from behind an edge; tracking opens the spacing; wipe uncovers from the left. */
  variant?: InViewTitleVariant;
  as?: "h1" | "h2" | "h3" | "h4";
  /** Line breaks for the line variant. Without them the title rises as one block. */
  lines?: readonly string[];
  /** False plays the reveal again every time the title comes back into view. */
  once?: boolean;
  className?: string;
  id?: string;
};

type InViewTitleVariant = "blur" | "word" | "line" | "tracking" | "wipe";
```

## Example

Runs as it is after `add in-view-title --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Segmented } from "@/components/uiframe/Field";
import { InViewTitle, type InViewTitleVariant } from "@/components/uiframe/InViewTitle";
import css from "./InViewTitle.module.css";

const variants = [
  { value: "blur", label: "Blur" }, { value: "word", label: "Word" }, { value: "line", label: "Line" },
  { value: "tracking", label: "Space" }, { value: "wipe", label: "Wipe" }
];

export default function InViewTitleDemo() {
  const [variant, setVariant] = useState("blur");
  const [round, setRound] = useState(0);
  return (
    <div className={css.demo}>
      <Segmented label="Reveal style" value={variant} onChange={setVariant} options={variants} />
      <div className={css.stage}>
        <InViewTitle key={variant + round} variant={variant as InViewTitleVariant} as="h3" className={css.title}
          text="Find the invoice before the call ends" lines={["Find the invoice", "before the call ends"]} />
        <p className={css.copy}>Plays once, when the title is scrolled into view.</p>
      </div>
      <Button variant="secondary" size="sm" onClick={() => setRound(round + 1)}>Play again</Button>
    </div>
  );
}
```
