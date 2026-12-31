# Hold to confirm

A button that commits only after the press is held, for actions a stray tap must not start.

- Name: `hold-to-confirm`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add hold-to-confirm
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/hold-to-confirm.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { HoldToConfirm } from "@/components/uiframe/HoldToConfirm";
```

## Props

```ts
type HoldToConfirmProps = {
  /** Say what holding does, such as "Hold to delete project". */
  label: string;
  onConfirm: () => void;
  confirmedLabel?: string;
  /** Milliseconds to hold. */
  duration?: number;
  /** Leading icon. Pass null for none. */
  icon?: ReactNode;
  tone?: "danger" | "neutral";
  /** Set it back to false to use the button again, after an undo or a failed request. */
  confirmed?: boolean;
  onConfirmedChange?: (confirmed: boolean) => void;
  onHoldChange?: (holding: boolean) => void;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};
```

## Example

Runs as it is after `add hold-to-confirm --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Key01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { HoldToConfirm } from "@/components/uiframe/HoldToConfirm";
import css from "./HoldToConfirm.module.css";

export default function HoldToConfirmDemo() {
  const [deleted, setDeleted] = useState(false);
  const [holding, setHolding] = useState(false);
  const [rotated, setRotated] = useState(false);
  // Undo goes away once pressed, so it hands focus back to the button it restores.
  const remove = useRef<HTMLButtonElement>(null);
  const replace = useRef<HTMLButtonElement>(null);
  return (
    <div className={css.card}>
      <div className={css.row}>
        <div className={css.text}>
          <span className={css.title}>Delete Riverside project</span>
          <span className={css.note}>{deleted ? "Deleted. You can restore it for 30 days." : holding ? "Keep holding" : "38 tasks and 12 files go with it."}</span>
        </div>
        <div className={css.actions}>
          <HoldToConfirm ref={remove} label="Hold to delete" confirmedLabel="Deleted" confirmed={deleted} onConfirmedChange={setDeleted} onConfirm={() => {}} onHoldChange={setHolding} />
          {deleted && <Button variant="ghost" onClick={() => { setDeleted(false); remove.current?.focus({ preventScroll: true }); }}>Undo</Button>}
        </div>
      </div>
      <div className={css.row}>
        <div className={css.text}>
          <span className={css.title}>Replace the signing key</span>
          <span className={css.note}>{rotated ? "The new key is active." : "Apps with the old key stop working."}</span>
        </div>
        <div className={css.actions}>
          <HoldToConfirm
            ref={replace} tone="neutral" duration={800} label="Hold to replace" confirmedLabel="Replaced" confirmed={rotated} onConfirmedChange={setRotated} onConfirm={() => {}}
            icon={<HugeiconsIcon icon={Key01Icon} size={16} strokeWidth={1.6} />}
          />
          {rotated && <Button variant="ghost" onClick={() => { setRotated(false); replace.current?.focus({ preventScroll: true }); }}>Undo</Button>}
        </div>
      </div>
    </div>
  );
}
```
