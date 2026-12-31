# Wave text

Sends a wave through the letters of a heading on hover, on sight or on demand.

- Name: `wave-text`
- Tier: free, MIT licence
- Category: Text, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add wave-text
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/wave-text.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { WaveText } from "@/components/uiframe/WaveText";
```

## Props

```ts
type WaveTextProps = {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  /** wave rises and settles, bounce hops and lands with a squash, scatter knocks letters loose and pulls them home. */
  variant?: WaveTextVariant;
  /** both sweeps once when seen and ripples under the pointer. manual only answers play(). */
  trigger?: "hover" | "in-view" | "both" | "manual";
  /** Height a letter reaches, as a share of the font size. */
  amplitude?: number;
  /** Seconds between neighbouring letters. */
  stagger?: number;
  /** Colour at the top of the travel. "currentColor" keeps one colour. */
  tint?: string;
  ref?: Ref<WaveTextHandle>;
  className?: string;
};

type WaveTextVariant = "wave" | "bounce" | "scatter";

type WaveTextHandle = {
  /** Sends a wave outward from a letter; 0, the first letter, by default. */
  play: (from?: number) => void;
};
```

## Example

Runs as it is after `add wave-text --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Segmented } from "@/components/uiframe/Field";
import { WaveText, type WaveTextHandle, type WaveTextVariant } from "@/components/uiframe/WaveText";
import css from "./WaveText.module.css";

const variants = [{ value: "wave", label: "Wave" }, { value: "bounce", label: "Bounce" }, { value: "scatter", label: "Scatter" }];

export default function WaveTextDemo() {
  const [variant, setVariant] = useState("wave");
  const [picked, setPicked] = useState(false);
  const [sent, setSent] = useState(0);
  const title = useRef<WaveTextHandle>(null);
  const reply = useRef<WaveTextHandle>(null);
  // Waves start once the new text or movement is on screen.
  useEffect(() => { if (sent) reply.current?.play(); }, [sent]);
  useEffect(() => { if (picked) title.current?.play(); }, [variant, picked]);
  return (
    <div className={css.demo}>
      <Segmented label="Movement" value={variant} onChange={next => { setVariant(next); setPicked(true); }} options={variants} />
      <WaveText ref={title} as="h3" className={css.title} variant={variant as WaveTextVariant} text="Make a small splash" />
      <p className={css.hint}>Hover or drag along the words.</p>
      <div className={css.row}>
        <Button variant="secondary" onClick={() => setSent(sent % 12 + 1)}>Send thanks</Button>
        <WaveText ref={reply} trigger="manual" variant="bounce" tint="var(--uf-green)" className={css.reply}
          text={`Thanks sent to ${sent} of 12`} />
      </div>
    </div>
  );
}
```
