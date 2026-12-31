# Elastic slider

A tactile slider that clicks into its marks and stretches when it is pulled past either end.

- Name: `elastic-slider`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add elastic-slider
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/elastic-slider.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ElasticSlider } from "@/components/uiframe/ElasticSlider";
```

## Props

```ts
type ElasticSliderProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  /** Called on every step while dragging or pressing keys. */
  onChange?: (value: number) => void;
  /** Called once when a drag ends, a key changes the value or a mark is pressed. */
  onCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Default a tenth of the range. */
  largeStep?: number;
  /** Detents. A dragged thumb clicks into each one and holds for a few pixels. */
  marks?: readonly SliderMark[];
  format?: (value: number) => string;
  showValue?: boolean;
  /** Icons at the ends. They are pushed outward when the track is pulled past them. */
  leading?: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
  name?: string;
  className?: string;
};

type SliderMark = number | { value: number; label?: string };
```

## Example

Runs as it is after `add elastic-slider --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { VolumeHighIcon, VolumeLowIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { glyph } from "@/components/uiframe/core";
import { ElasticSlider } from "@/components/uiframe/ElasticSlider";
import css from "./ElasticSlider.module.css";

export default function ElasticSliderDemo() {
  const [volume, setVolume] = useState(60);
  const [speed, setSpeed] = useState(1);
  return (
    <div className={css.card}>
      <ElasticSlider label="Call volume" value={volume} onChange={setVolume} format={value => `${value}%`}
        leading={<HugeiconsIcon icon={VolumeLowIcon} {...glyph} />} trailing={<HugeiconsIcon icon={VolumeHighIcon} {...glyph} />} />
      <ElasticSlider label="Playback speed" value={speed} onChange={setSpeed} min={0.5} max={2} step={0.05} format={value => `${value.toFixed(2)}x`}
        marks={[{ value: 0.5, label: "0.5x" }, { value: 1, label: "Normal" }, { value: 1.5, label: "1.5x" }, { value: 2, label: "2x" }]} />
      <ElasticSlider label="Microphone gain" defaultValue={30} disabled />
    </div>
  );
}
```
