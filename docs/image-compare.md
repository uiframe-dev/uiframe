# Image compare

Slide a divider across two versions of a picture to see what changed.

- Name: `image-compare`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add image-compare
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/image-compare.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ImageCompare } from "@/components/uiframe/ImageCompare";
```

## Props

```ts
type ImageCompareProps = {
  /** The original, on the left or top. Give images their own alt text. */
  before: ReactNode;
  /** The result, on the right or bottom. */
  after: ReactNode;
  /** Divider position in percent from the left or top. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  orientation?: "horizontal" | "vertical";
  /** Captions over the two sides, also read with the divider's position. */
  labels?: readonly [string, string];
  /** Hides the captions on screen. */
  hideLabels?: boolean;
  /** Accessible name of the divider. */
  label?: string;
  /** CSS aspect-ratio of the frame. */
  ratio?: string;
  className?: string;
};
```

## Example

Runs as it is after `add image-compare --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { ImageCompare } from "@/components/uiframe/ImageCompare";
import css from "./ImageCompare.module.css";

export default function ImageCompareDemo() {
  const [direction, setDirection] = useState<"horizontal" | "vertical">("horizontal");
  return (
    <div className={css.demo}>
      <ImageCompare before={<img src="https://uiframe.dev/photos/scenes/harbour-day.webp" alt="The harbour by day" draggable={false} />}
        after={<img src="https://uiframe.dev/photos/scenes/harbour-evening.webp" alt="The harbour in the evening, with lit windows" draggable={false} />} labels={["Day", "Evening"]} label="Compare day and evening" orientation={direction} />
      <div className={css.choice}>
        <Segmented label="Divider direction" value={direction} onChange={value => setDirection(value as typeof direction)}
          options={[{ value: "horizontal", label: "Side by side" }, { value: "vertical", label: "Top and bottom" }]} />
      </div>
    </div>
  );
}
```
