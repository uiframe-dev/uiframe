# Toast

One short confirmation at the edge of the screen, driven by local state.

- Name: `toast`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add toast
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/toast.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Toast } from "@/components/uiframe/Toast";
```

## Props

```ts
type ToastProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  tone?: ToastCardTone;
  action?: { label: string; onPress: () => void };
  /** Milliseconds on screen. Hover, focus, dragging and a hidden tab pause it; 0 keeps the toast until dismissed. */
  duration?: number;
  position?: ToastPosition;
  /** Renders in place, inside the nearest layout, instead of at the edge of the window. */
  inline?: boolean;
  className?: string;
};

type ToastCardTone = "success" | "info" | "warning" | "error" | "loading";

type ToastPosition = "bottom-left" | "bottom-center" | "bottom-right";
```

## Example

Runs as it is after `add toast --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Toast } from "@/components/uiframe/Toast";
import css from "./Toast.module.css";

const cases = {
  saved: { tone: "success", title: "Changes saved", description: "The delivery address is up to date." },
  offline: { tone: "warning", title: "You are offline", description: "Edits are kept here until the connection returns." },
  failed: { tone: "error", title: "Export failed", description: "The connection dropped halfway." },
  exported: { tone: "success", title: "Export ready", description: "412 rows are in your downloads." }
} as const;
type Case = keyof typeof cases;

export default function ToastDemo() {
  const [kind, setKind] = useState<Case>("saved");
  const [open, setOpen] = useState(true);
  const show = (next: Case) => { setKind(next); setOpen(true); };
  return (
    <div className={css.demo}>
      <div className={css.row}>
        <Button variant="secondary" onClick={() => show("saved")}>Save</Button>
        <Button variant="secondary" onClick={() => show("offline")}>Go offline</Button>
        <Button variant="secondary" onClick={() => show("failed")}>Export</Button>
      </div>
      <div className={css.stage}>
        <Toast inline position="bottom-center" open={open} onOpenChange={setOpen} duration={8000} {...cases[kind]}
          action={kind === "failed" ? { label: "Try again", onPress: () => show("exported") } : undefined} />
      </div>
    </div>
  );
}
```
