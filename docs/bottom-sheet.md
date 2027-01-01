# Bottom sheet

A sheet that rises from the bottom edge, rests at a peek or full height and follows the finger.

- Name: `bottom-sheet`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add bottom-sheet
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/bottom-sheet.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { BottomSheet } from "@/components/uiframe/BottomSheet";
```

## Props

```ts
type BottomSheetProps = {
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Content, or a function that receives `close`. */
  children?: ReactNode | ((close: () => void) => ReactNode);
  /** Resting heights as fractions of the viewport, for example [0.45, 0.9], or "content" for one height that fits what is inside. */
  snapPoints?: readonly number[] | "content";
  /** Index of the snap point it opens at, counted from the smallest. */
  defaultSnap?: number;
  onSnapChange?: (index: number) => void;
  closeLabel?: string;
  className?: string;
};
```

## Example

Runs as it is after `add bottom-sheet --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { BottomSheet } from "@/components/uiframe/BottomSheet";
import { Button } from "@/components/uiframe/Button";
import css from "./BottomSheet.module.css";

const stops = [
  ["09:10", "Depot, Kestrel Way", "Loaded 14 parcels"], ["09:42", "Orchard Clinic", "Signed by reception"], ["10:05", "12 Mill Lane", "Left with a neighbour"],
  ["10:31", "Fenwick Library", "Signed by J. Osei"], ["11:15", "Harbour Row, Unit 4", "Next stop"], ["11:40", "Calder Street School", "Call on arrival"],
  ["12:20", "7 Rosewood Close", "Side gate"], ["13:05", "Tarn Bakery", "Rear entrance"], ["13:50", "Depot, Kestrel Way", "End of route"]
];

export default function BottomSheetDemo() {
  const [level, setLevel] = useState<number | null>(null);
  return (
    <div className={css.stage}>
      <BottomSheet
        trigger={<Button variant="secondary">Show route</Button>} title="Route 12" description="4 of 9 stops done, on time"
        snapPoints={[.45, .92]} onSnapChange={setLevel} onOpenChange={open => { if (open) setLevel(0); }}
      >
        <ol className={css.stops}>
          {stops.map(([time, place, note], index) => (
            <li key={time} data-done={index < 4 || undefined}>
              <time>{time}</time>
              <span className={css.place}>{place}<small>{note}</small></span>
            </li>
          ))}
        </ol>
      </BottomSheet>
      <BottomSheet trigger={<Button variant="ghost">Share route</Button>} title="Share route" snapPoints="content">
        {close => (
          <div className={css.actions}>
            <Button variant="secondary" onClick={close}>Copy link</Button>
            <Button variant="secondary" onClick={close}>Send to the driver</Button>
            <Button variant="secondary" onClick={close}>Print run sheet</Button>
          </div>
        )}
      </BottomSheet>
      <p className={css.hint}>{level === null ? "" : `The route last rested at ${level === 0 ? "a peek" : "full height"}. `}Drag a sheet by its header, or use the arrow keys on the handle.</p>
    </div>
  );
}
```
