# Action button

A button for a single save or publish that shows the work and the result where you pressed.

- Name: `action-button`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add action-button
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/action-button.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ActionButton } from "@/components/uiframe/ActionButton";
```

## Props

```ts
type ActionButtonProps = Omit<ButtonProps, "children" | "onClick" | "loading" | "iconOnly"> & {
  label: string;
  /** Runs on press. The working state lasts until the promise settles. */
  onAction: () => void | Promise<unknown>;
  pendingLabel?: string;
  successLabel?: string;
  /** Shown for a moment when the action fails. */
  failureLabel?: string;
  /** Milliseconds before a success returns to rest. 0 keeps it. */
  resetAfter?: number;
  onError?: (error: unknown) => void;
  /** Mark after the label at rest. Pass null for none. */
  trailing?: ReactNode;
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  /** Square icon button. Give it an aria-label. */
  iconOnly?: boolean;
  /** Shows a spinner in place of the label. The button keeps its width and its focus, and ignores presses. */
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
};
```

## Example

Runs as it is after `add action-button --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { ActionButton } from "@/components/uiframe/ActionButton";
import css from "./ActionButton.module.css";

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function ActionButtonDemo() {
  const [note, setNote] = useState("Autumn menu, 14\u00a0dishes. Last published 2\u00a0May.");
  const [tries, setTries] = useState(0);
  return (
    <div className={css.card}>
      <div className={css.text}>
        <span className={css.title}>Ready to publish</span>
        <span className={css.note} role="status">{note}</span>
      </div>
      <div className={css.row}>
        <ActionButton
          label="Publish menu" pendingLabel="Publishing" successLabel="Published"
          onAction={async () => { await wait(1300); setNote("Published just now. Guests see the new menu."); }}
        />
        <ActionButton variant="secondary" label="Save draft" pendingLabel="Saving" successLabel="Draft saved" trailing={null} onAction={() => wait(900)} />
        <ActionButton
          variant="secondary" label="Sync prices" pendingLabel="Syncing" successLabel="Prices synced"
          onAction={async () => { await wait(1000); setTries(now => now + 1); if (tries % 2 === 0) throw new Error("offline"); setNote("Prices match the till."); }}
          onError={() => setNote("The till did not answer. Nothing was changed.")}
        />
      </div>
    </div>
  );
}
```
