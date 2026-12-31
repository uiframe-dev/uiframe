# Color picker

Chooses a color by eye or by value, with opacity, a contrast check and saved swatches.

- Name: `color-picker`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 13, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add color-picker
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/color-picker.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ColorPicker } from "@/components/uiframe/ColorPicker";
```

## Props

```ts
type ColorPickerProps = {
  label: string;
  /** Hex, rgb(), hsl() or oklch(). */
  value?: string;
  defaultValue?: string;
  /** Always uppercase hex, with two alpha digits when the colour is not opaque. */
  onChange?: (hex: string) => void;
  hint?: string;
  error?: string;
  /** Offers opacity. Default true. */
  alpha?: boolean;
  /** The colour this one will sit on. Adds the WCAG contrast row. */
  against?: string;
  /** Saved colours. */
  swatches?: readonly string[];
  defaultSwatches?: readonly string[];
  onSwatchesChange?: (swatches: readonly string[]) => void;
  /** Saving past this drops the oldest. */
  maxSwatches?: number;
  defaultFormat?: ColorPickerFormat;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

type ColorPickerFormat = "hex" | "rgb" | "hsl" | "oklch";
```

## Example

Runs as it is after `add color-picker --example`, which also brings its stylesheet and sample data.

```tsx
import { useState, type CSSProperties } from "react";
import { ColorPicker } from "@/components/uiframe/ColorPicker";
import css from "./ColorPicker.module.css";

export default function ColorPickerDemo() {
  const [text, setText] = useState("#1F5FD6");
  const [sheet, setSheet] = useState("#F4F7FD");
  return (
    <div className={css.card}>
      <div className={css.preview} style={{ "--tone": text, "--sheet": sheet } as CSSProperties}>
        <strong>Invoice 2048</strong>
        <span>Thank you for your order. Payment is due in 30 days.</span>
      </div>
      <div className={css.pair}>
        <ColorPicker label="Text" value={text} onChange={setText} against={sheet}
          defaultSwatches={["#1F5FD6", "#17171A", "#0F766E", "#B4232C"]} />
        <ColorPicker label="Paper" value={sheet} onChange={setSheet} alpha={false} defaultFormat="oklch"
          defaultSwatches={["#FFFFFF", "#F4F7FD", "#FBF7EF"]} />
      </div>
    </div>
  );
}
```
