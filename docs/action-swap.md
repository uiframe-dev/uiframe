# Action swap

One button that steps through related states in place, such as Follow and Following.

- Name: `action-swap`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add action-swap
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/action-swap.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ActionSwap } from "@/components/uiframe/ActionSwap";
```

## Props

```ts
type ActionSwapProps = {
  /** In order. Each press moves to the next and wraps around. */
  states: readonly ActionSwapState[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Runs on press. Return a promise to show a working phase; a rejection keeps the current state. */
  onAction?: (next: ActionSwapState, current: ActionSwapState) => void | PromiseLike<unknown>;
  failureLabel?: string;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

type ActionSwapState = {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "quiet";
  /** Shown while the action runs on the way into this state. Without it the button folds into a spinner. */
  pendingLabel?: string;
  /** Milliseconds before this state moves on by itself, for short confirmations. */
  holdFor?: number;
};
```

## Example

Runs as it is after `add action-swap --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { MailSend01Icon, Notification03Icon, Tick02Icon, UserAdd01Icon, UserCheck01Icon } from "@hugeicons/core-free-icons";
import { ActionSwap } from "@/components/uiframe/ActionSwap";
import { Avatar } from "@/components/uiframe/Avatar";
import css from "./ActionSwap.module.css";

const icon = (mark: typeof Tick02Icon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function ActionSwapDemo() {
  const [tries, setTries] = useState(0);
  return (
    <ul className={css.list}>
      <li>
        <Avatar decorative name="Oona Lindqvist" /><span><b>Oona Lindqvist</b><small>Writes the weekly notes</small></span>
        <ActionSwap states={[
          { id: "follow", label: "Follow", icon: icon(UserAdd01Icon), tone: "accent" },
          { id: "following", label: "Following", icon: icon(UserCheck01Icon), tone: "quiet" }
        ]} />
      </li>
      <li>
        <Avatar decorative name="Tomas Reyes" /><span><b>Tomas Reyes</b><small>Not on the team yet</small></span>
        <ActionSwap
          onAction={next => next.id === "sent" ? wait(1100) : undefined}
          states={[
            { id: "idle", label: "Send invite", icon: icon(MailSend01Icon) },
            { id: "sent", label: "Sent", icon: icon(Tick02Icon), tone: "success", pendingLabel: "Sending", holdFor: 2200 }
          ]}
        />
      </li>
      <li>
        <Avatar decorative name="Release notes" shape="square" /><span><b>Release notes</b><small>The first try fails here</small></span>
        <ActionSwap
          onAction={async () => { await wait(900); setTries(now => now + 1); if (tries === 0) throw new Error("offline"); }}
          states={[
            { id: "off", label: "Notify me", icon: icon(Notification03Icon) },
            { id: "on", label: "Subscribed", icon: icon(Tick02Icon), tone: "success" }
          ]}
        />
      </li>
    </ul>
  );
}
```
