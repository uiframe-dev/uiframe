# Toast stack

A queue of short results raised from anywhere, stacked until you reach for them.

- Name: `toast-stack`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add toast-stack
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/toast-stack.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ToastStack } from "@/components/uiframe/ToastStack";
```

## Props

```ts
type ToastStackProps = {
  queue?: ToastStackQueue;
  label?: string;
  position?: ToastStackPosition;
  /** How many toasts show at once; the rest wait behind. */
  visible?: number;
  /** Base time on screen in ms. Warnings and errors stay 1.6 times longer. */
  duration?: number;
  /** Alt+T moves focus to the newest toast. */
  hotkey?: boolean;
  /** Pins the stack to the nearest positioned ancestor instead of the window. */
  contained?: boolean;
  className?: string;
};

type ToastStackQueue = {
  (options: ToastStackOptions | string): string;
  success: (title: ReactNode, options?: Extra) => string;
  error: (title: ReactNode, options?: Extra) => string;
  loading: (title: ReactNode, options?: Extra) => string;
  /** Changes a toast in place and restarts its timer. Does nothing when it has already gone. */
  update: (id: string, patch: Partial<Omit<ToastStackOptions, "id">>) => void;
  /** Closes one toast, or every toast when called without an id. */
  dismiss: (id?: string) => void;
  /** Shows a loading toast that turns into the result. The promise is returned untouched. */
  promise: <T>(work: Promise<T>, copy: {
    loading: ReactNode;
    success: ReactNode | ((value: T) => ReactNode);
    error: ReactNode | ((reason: unknown) => ReactNode);
  }) => Promise<T>;
  subscribe: (listener: () => void) => () => void;
  read: () => readonly ToastStackItem[];
};

type ToastStackOptions = {
  /** Reuse an id to change the toast already on screen. */
  id?: string;
  tone?: ToastCardTone;
  title: ReactNode;
  description?: ReactNode;
  /** One follow-up, such as Undo. The toast closes after it unless `keepOpen` is set. */
  action?: { label: string; onPress: (id: string) => void; keepOpen?: boolean };
  /** Milliseconds on screen. Defaults to the stack's duration; 0 keeps it until dismissed. Loading always waits. */
  duration?: number;
};

type ToastCardTone = "success" | "info" | "warning" | "error" | "loading";

type Extra = Omit<ToastStackOptions, "title" | "tone">;

type ToastStackItem = ToastStackOptions & { id: string; revision: number };

type ToastStackPosition = "bottom-left" | "bottom-center" | "bottom-right";
```

## Example

Runs as it is after `add toast-stack --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { ToastStack, createToastQueue } from "@/components/uiframe/ToastStack";
import css from "./ToastStack.module.css";

export default function ToastStackDemo() {
  const [toast] = useState(() => createToastQueue());
  useEffect(() => {
    toast({ id: "a", tone: "info", title: "Import finished", description: "412 customers were added.", duration: 0 });
    toast({ id: "b", tone: "warning", title: "3 rows were skipped", description: "They have no email address.", duration: 0 });
    toast({ id: "c", tone: "success", title: "Invoice sent", description: "A copy is in your outbox.", duration: 0 });
  }, [toast]);
  const publish = () => void toast.promise(new Promise(done => setTimeout(done, 1800)), {
    loading: "Publishing price list", success: "Price list published", error: "Price list was not published"
  });
  return (
    <div className={css.demo}>
      <div className={css.row}>
        <Button variant="secondary" onClick={() => toast({
          tone: "info", title: "Order archived", action: { label: "Undo", onPress: () => { toast.success("Order restored"); } }
        })}>Archive</Button>
        <Button variant="secondary" onClick={publish}>Publish</Button>
        <Button variant="secondary" onClick={() => toast.error("Payment was declined", { description: "Ask the customer for another card." })}>Charge card</Button>
        <Button variant="ghost" onClick={() => toast.dismiss()}>Clear</Button>
      </div>
      <ToastStack queue={toast} contained position="bottom-center" />
    </div>
  );
}
```
