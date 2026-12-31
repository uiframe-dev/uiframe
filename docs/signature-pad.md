# Signature pad

Captures a drawn or typed signature and hands it over as a cropped PNG.

- Name: `signature-pad`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add signature-pad
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/signature-pad.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SignaturePad } from "@/components/uiframe/SignaturePad";
```

## Props

```ts
type SignaturePadProps = {
  /** Called when a stroke ends and after every edit. Null when the pad is empty. */
  onChange?: (value: SignaturePadValue | null) => void;
  defaultStrokes?: SignaturePadStroke[];
  /** Accessible name of the field. */
  label?: string;
  /** Printed under the line, such as the signer's full name. */
  signer?: string;
  hint?: string;
  /** Lets people type their name instead of drawing. Turn off only when a drawing is legally required. */
  allowTyping?: boolean;
  /** File name of the downloaded PNG, without extension. */
  fileName?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  ref?: Ref<SignaturePadHandle>;
};

type SignaturePadValue = {
  method: "drawn" | "typed";
  /** Transparent PNG, cropped to the signature. Always dark ink, whatever the theme. */
  dataUrl: string;
  /** What the signer typed. Empty for a drawn signature. */
  text: string;
  /** What the signer drew. Empty for a typed signature. */
  strokes: SignaturePadStroke[];
};

type SignaturePadStroke = { ink: SignaturePadInk; points: { x: number; y: number; w: number }[] };

type SignaturePadInk = "black" | "blue";

type SignaturePadHandle = {
  /** `message` is announced instead of "Signature cleared", such as "Signature saved." after the host took a copy. */
  clear: (message?: string) => void;
  undo: () => void;
  toDataURL: () => string | null;
};
```

## Example

Runs as it is after `add signature-pad --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { SignaturePad, type SignaturePadHandle, type SignaturePadValue } from "@/components/uiframe/SignaturePad";
import css from "./SignaturePad.module.css";

export default function SignaturePadDemo() {
  const pad = useRef<SignaturePadHandle>(null);
  const [signature, setSignature] = useState<SignaturePadValue | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <section className={css.card}>
      <h3>Delivery confirmation</h3>
      <p>Order 20418, 6 parcels, left at reception.</p>
      <SignaturePad ref={pad} signer="Ines Okafor" fileName="delivery-20418" label="Signature of Ines Okafor" onChange={setSignature} />
      <div className={css.foot}>
        <span className={css.preview}>
          {saved ? <><span>Saved</span><img src={saved} alt="Saved signature" /></> : "Nothing saved yet"}
        </span>
        {/* aria-disabled keeps the keyboard on the button when saving empties the pad. */}
        <Button className={css.confirm} aria-disabled={!signature || undefined} onClick={() => {
          if (!signature) return;
          setSaved(signature.dataUrl);
          pad.current?.clear("Signature saved. The pad is ready for the next one.");
        }}>Confirm delivery</Button>
      </div>
    </section>
  );
}
```
