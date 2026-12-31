# Confirm morph

A button that asks, works, reports and offers undo in its own place instead of opening a dialog.

- Name: `confirm-morph`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 10, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add confirm-morph
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/confirm-morph.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ConfirmMorph } from "@/components/uiframe/ConfirmMorph";
```

## Props

```ts
type ConfirmMorphProps = {
  label: string;
  icon?: ReactNode;
  /** The question, such as "Delete 3 files?". Defaults to the label with a question mark. */
  prompt?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  pendingLabel?: string;
  doneLabel?: string;
  errorLabel?: string;
  retryLabel?: string;
  undoLabel?: string;
  undoingLabel?: string;
  /** Colours the confirm answer. The resting button stays neutral. */
  tone?: "danger" | "neutral";
  /** press answers at once, hold asks for a held press, countdown leaves some seconds to cancel. */
  mode?: "press" | "hold" | "countdown";
  holdDuration?: number;
  /** Seconds counted down in countdown mode. */
  countdown?: number;
  /** Return a promise to show the working state. A rejection shows the error with Retry. */
  onConfirm: () => void | Promise<unknown>;
  /** Adds Undo to the result. */
  onUndo?: () => void | Promise<unknown>;
  onCancel?: () => void;
  state?: ConfirmMorphState;
  defaultState?: ConfirmMorphState;
  onStateChange?: (state: ConfirmMorphState) => void;
  /** Milliseconds before an unanswered question returns to rest. 0 waits for ever. */
  confirmTimeout?: number;
  /** Milliseconds a result stays. 0 keeps it. */
  resultTimeout?: number;
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
};

type ConfirmMorphState = "idle" | "confirming" | "counting" | "pending" | "done" | "error";
```

## Example

Runs as it is after `add confirm-morph --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Archive02Icon, Delete02Icon, Key01Icon } from "@hugeicons/core-free-icons";
import { ConfirmMorph } from "@/components/uiframe/ConfirmMorph";
import css from "./ConfirmMorph.module.css";

const icon = (mark: typeof Delete02Icon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function ConfirmMorphDemo() {
  const [tries, setTries] = useState(0);
  return (
    <dl className={css.card}>
      <div>
        <dt>Press to answer</dt>
        <dd><ConfirmMorph label="Delete files" icon={icon(Delete02Icon)} prompt="Delete 3 files?" onConfirm={() => wait(1000)} onUndo={() => wait(700)} /></dd>
      </div>
      <div>
        <dt>Hold to answer</dt>
        <dd><ConfirmMorph label="Revoke key" icon={icon(Key01Icon)} mode="hold" confirmLabel="Revoke" pendingLabel="Revoking" doneLabel="Revoked" onConfirm={() => wait(900)} /></dd>
      </div>
      <div>
        <dt>Time to cancel</dt>
        <dd><ConfirmMorph label="Clear history" mode="countdown" confirmLabel="Clear" pendingLabel="Clearing" doneLabel="Cleared" onConfirm={() => wait(800)} /></dd>
      </div>
      <div>
        <dt>Fails, then works</dt>
        <dd>
          <ConfirmMorph
            tone="neutral" label="Archive board" icon={icon(Archive02Icon)} confirmLabel="Archive" pendingLabel="Archiving" doneLabel="Archived"
            onConfirm={async () => { await wait(900); setTries(now => now + 1); if (tries % 2 === 0) throw new Error("offline"); }} onUndo={() => wait(600)}
          />
        </dd>
      </div>
    </dl>
  );
}
```
