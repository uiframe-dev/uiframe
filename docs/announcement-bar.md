# Announcement bar

A slim bar for site-wide news that can rotate messages and count down.

- Name: `announcement-bar`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add announcement-bar
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/announcement-bar.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { AnnouncementBar } from "@/components/uiframe/AnnouncementBar";
```

## Props

```ts
type AnnouncementBarProps = {
  messages: readonly AnnouncementBarMessage[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Milliseconds per message. */
  interval?: number;
  /** Moves through the messages by itself. Always off when the visitor prefers reduced motion. */
  autoPlay?: boolean;
  /** Previous, pause and next. Shown by default whenever there is more than one message. */
  controls?: boolean;
  dismissible?: boolean;
  tone?: "neutral" | "accent";
  /** Remembers a dismissal in this browser under this key. Use a new key for a new campaign. */
  rememberAs?: string;
  onCountdownEnd?: (message: AnnouncementBarMessage) => void;
  label?: string;
  className?: string;
  ref?: Ref<HTMLElement>;
};

type AnnouncementBarMessage = {
  id: string;
  message: ReactNode;
  action?: { label: string; href?: string; onPress?: () => void };
  /** Counts down to a moment, such as the end of an offer. Give strings an offset, so everyone sees the same end. */
  countdown?: { to: Date | number | string; label?: string };
};
```

## Example

Runs as it is after `add announcement-bar --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { AnnouncementBar } from "@/components/uiframe/AnnouncementBar";
import { Button } from "@/components/uiframe/Button";
import css from "./AnnouncementBar.module.css";

export default function AnnouncementBarDemo() {
  const [open, setOpen] = useState(true);
  const bar = useRef<HTMLElement>(null), back = useRef(false);
  // The button that brings the bar back leaves with that press, so focus moves into the bar.
  useEffect(() => { if (open && back.current) { back.current = false; bar.current?.querySelector("button")?.focus({ preventScroll: true }); } }, [open]);
  const [end, setEnd] = useState(NaN);
  useEffect(() => setEnd(Date.now() + 2 * 864e5 + 5 * 36e5), []);
  return (
    <div className={css.demo}>
      <div className={css.page}>
        <AnnouncementBar ref={bar} tone="accent" open={open} onOpenChange={setOpen} messages={[
          { id: "sale", message: "Annual plans are 20% off.", countdown: { to: end, label: "Ends in" }, action: { label: "See plans", onPress: () => {} } },
          { id: "views", message: "Saved views now work across your whole team.", action: { label: "Read more", onPress: () => {} } },
          { id: "hours", message: "Support is closed on Monday." }
        ]} />
        <div className={css.body}>
          {open ? "The page moves up when the bar is dismissed." : <Button size="sm" variant="secondary" onClick={() => { back.current = true; setOpen(true); }}>Show the bar again</Button>}
        </div>
      </div>
      <div className={css.page}>
        <AnnouncementBar label="Maintenance" dismissible={false}
          messages={[{ id: "maintenance", message: "Planned maintenance on Sunday, 02:00 to 03:00 UTC." }]} />
        <div className={css.body}>A single notice that stays.</div>
      </div>
    </div>
  );
}
```
