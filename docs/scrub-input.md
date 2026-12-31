# Scrub input

A compact inspector field: drag the label to tune a number, or type a value, a unit or a sum.

- Name: `scrub-input`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add scrub-input
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/scrub-input.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ScrubInput } from "@/components/uiframe/ScrubInput";
```

## Props

```ts
type ScrubInputProps = {
  /** Accessible name, and the visible handle unless `icon` is given. */
  label: string;
  /** A 16px icon shown as the handle instead of the label text. */
  icon?: ReactNode;
  value?: number;
  defaultValue?: number;
  /** Fires on every scrub step. Save on `onCommit` instead. */
  onChange?: (value: number) => void;
  /** Fires once when a change settles: a drag ends, typing is confirmed, or a key step lands. */
  onCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Step with Alt held. A tenth of a step by default. */
  fineStep?: number;
  /** Step with Shift held. Ten steps by default. */
  coarseStep?: number;
  /** Pointer travel for one step, in px. */
  pixelsPerStep?: number;
  /** Runs from max back to min, as a rotation does. Needs both limits. */
  wrap?: boolean;
  unit?: string;
  defaultUnit?: string;
  /** Units people may type, such as ["px", "%"]. More than one makes the unit a button that cycles them. */
  units?: readonly string[];
  onUnitChange?: (unit: string) => void;
  /** Double-clicking the handle returns here. */
  resetValue?: number;
  /** Shows the position between min and max as a quiet fill. On when both limits are set. */
  track?: boolean;
  /** Holds the mouse in place during a drag, so it never runs out of screen. On by default, where the browser allows it. */
  pointerLock?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};
```

## Example

Runs as it is after `add scrub-input --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Rotate01Icon, SquareRoundCornerIcon } from "@hugeicons/core-free-icons";
import { ScrubInput } from "@/components/uiframe/ScrubInput";
import { glyph } from "@/components/uiframe/core";
import css from "./ScrubInput.module.css";

export default function ScrubInputDemo() {
  const [width, setWidth] = useState(120);
  const [height, setHeight] = useState(72);
  const [turn, setTurn] = useState(12);
  const [corner, setCorner] = useState(14);
  const [opacity, setOpacity] = useState(80);
  return (
    <div className={css.panel}>
      <div className={css.stage}>
        <div className={css.shape} style={{ width, height, borderRadius: corner, rotate: `${turn}deg`, opacity: opacity / 100 }} />
      </div>
      <div className={css.grid}>
        <ScrubInput label="W" value={width} onChange={setWidth} min={8} max={240} unit="px" resetValue={120} />
        <ScrubInput label="H" value={height} onChange={setHeight} min={8} max={120} unit="px" resetValue={72} />
        <ScrubInput label="Rotation" icon={<HugeiconsIcon icon={Rotate01Icon} {...glyph} />} value={turn} onChange={setTurn}
          min={0} max={360} wrap unit="°" track={false} resetValue={0} />
        <ScrubInput label="Corner radius" icon={<HugeiconsIcon icon={SquareRoundCornerIcon} {...glyph} />} value={corner}
          onChange={setCorner} min={0} max={60} unit="px" />
        <ScrubInput label="Gap" defaultValue={16} min={0} units={["px", "%", "em"]} />
        <ScrubInput label="Opacity" value={opacity} onChange={setOpacity} min={0} max={100} unit="%" />
        <ScrubInput label="X" size="sm" defaultValue={24} />
        <ScrubInput label="Y" size="sm" defaultValue={0} disabled />
      </div>
      <p className={css.note}>Drag a label, hold Shift for bigger steps or Alt for finer ones, or type a sum such as 240/3.</p>
    </div>
  );
}
```
