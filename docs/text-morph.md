# Text morph

Turns one short label into the next while the letters they share glide into place.

- Name: `text-morph`
- Tier: free, MIT licence
- Category: Text, component
- Packages: none beyond React 19
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add text-morph
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/text-morph.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TextMorph } from "@/components/uiframe/TextMorph";
```

## Props

```ts
type TextMorphProps = {
  /** The label. Change it to morph. Keep it to one short line. */
  children: string;
  as?: "span" | "div" | "p" | "strong" | "h1" | "h2" | "h3" | "h4";
  /** Reads each new label to screen readers, politely. */
  announce?: boolean;
  className?: string;
  id?: string;
};
```

## Example

Runs as it is after `add text-morph --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { TextMorph } from "@/components/uiframe/TextMorph";
import css from "./TextMorph.module.css";

const publish = ["Publish", "Publishing", "Published"];
const stages = ["Draft saved", "In review", "Review requested", "Ready to send", "Sent"];

export default function TextMorphDemo() {
  const [step, setStep] = useState(0);
  const [following, setFollowing] = useState(false);
  const [stage, setStage] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function advance() {
    if (step === 1) return;
    if (step === 2) { setStep(0); return; }
    setStep(1);
    timer.current = setTimeout(() => setStep(2), 1200);
  }

  return (
    <div className={css.demo}>
      <p className={css.status}><TextMorph announce>{stages[stage]}</TextMorph><span className={css.after}>Proposal 214</span></p>
      <Button variant="secondary" size="sm" onClick={() => setStage((stage + 1) % stages.length)}>Next status</Button>
      <div className={css.row}>
        {/* The label sits in one element, so the button leaves the width to the morph. */}
        <button type="button" className={css.primary} onClick={advance} aria-disabled={step === 1 || undefined}>
          <TextMorph>{publish[step]}</TextMorph>
        </button>
        <button type="button" className={css.quiet} aria-pressed={following} onClick={() => setFollowing(!following)}>
          <TextMorph>{following ? "Following" : "Follow"}</TextMorph>
        </button>
      </div>
    </div>
  );
}
```
