# Text reveal

Brings a headline in word by word as the page opens.

- Name: `text-reveal`
- Tier: free, MIT licence
- Category: Text, component
- Packages: none beyond React 19
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add text-reveal
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/text-reveal.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TextReveal } from "@/components/uiframe/TextReveal";
```

## Props

```ts
type TextRevealProps = {
  /** The copy to reveal. A \n starts a new line. */
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p";
  /** Seconds before the first word moves. */
  delay?: number;
  className?: string;
  id?: string;
};
```

## Example

Runs as it is after `add text-reveal --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { TextReveal } from "@/components/uiframe/TextReveal";
import css from "./TextReveal.module.css";

export default function TextRevealDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className={css.demo}>
      <TextReveal key={"title" + round} as="h2" className={css.title} text={"Every record,\nready when you are"} />
      <TextReveal key={"copy" + round} as="p" className={css.copy} delay={.3}
        text="Search, sort and edit your customers in one place. Nothing is saved until the server says so." />
      <Button variant="secondary" size="sm" onClick={() => setRound(round + 1)}>Play again</Button>
    </div>
  );
}
```
