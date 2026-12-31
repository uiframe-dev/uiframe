# Notification center

A bell with an unread count that opens a grouped inbox to read, act on and clear updates.

- Name: `notification-center`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 22, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add notification-center
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/notification-center.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { NotificationCenter } from "@/components/uiframe/NotificationCenter";
```

## Props

```ts
type NotificationCenterProps = {
  /** Newest first. The host owns them: apply the callbacks below and pass the new list back. */
  items: readonly NotificationCenterItem[];
  state?: "ready" | "loading" | "error";
  onRetry?: () => void;
  onReadChange?: (ids: string[], read: boolean) => void;
  onDismiss?: (ids: string[]) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: Align;
  label?: string;
  className?: string;
};

type NotificationCenterItem = {
  id: string;
  title: string;
  description?: string;
  /** Short, already formatted: "4 min", "Yesterday". */
  time: string;
  /** Machine-readable form of `time`. */
  dateTime?: string;
  read?: boolean;
  tone?: NotificationCenterTone;
  /** A person behind the update. Shows their initials instead of the tone icon. */
  actor?: string;
  /** Heading the item sits under, for example "Today". Give neighbouring items the same one. */
  group?: string;
  /** The way to the thing the update is about. */
  action?: { label: string; onSelect: () => void };
};

type NotificationCenterTone = "info" | "success" | "warning" | "danger";

type Align = "start" | "center" | "end";
```

## Example

Runs as it is after `add notification-center --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { NotificationCenter, type NotificationCenterItem } from "@/components/uiframe/NotificationCenter";
import { Button } from "@/components/uiframe/Button";
import css from "./NotificationCenter.module.css";

const arrivals: Omit<NotificationCenterItem, "id">[] = [
  { group: "Today", title: "Priya Nair shared a view", actor: "Priya Nair", time: "Now", description: "“Renewals in March” is now in your sidebar." },
  { group: "Today", title: "Two records look the same", tone: "info", time: "Now", description: "Alder Dental and Alder Dental Care share a phone number. Merge them or keep both." }
];
const records = [["Harbor Studio", "Renewal, 14 March"], ["Alder Dental", "Waiting for a reply"], ["Pine & Rowe", "Contract sent"]];
const start: NotificationCenterItem[] = [
  { id: "1", group: "Today", title: "Dana Reyes mentioned you", actor: "Dana Reyes", time: "4 min", description: "“Can you check the renewal date before we send this?” on the Harbor Studio record." },
  { id: "2", group: "Today", title: "Customer import finished", tone: "success", time: "26 min", description: "214 records were added and 3 were skipped because their email address was missing." },
  { id: "3", group: "Today", title: "Storage is almost full", tone: "warning", time: "2 h", description: "This workspace has used 92% of its storage. New uploads stop at 100%." },
  { id: "4", group: "Earlier", title: "Omar Lindqvist joined the team", actor: "Omar Lindqvist", time: "Yesterday", read: true, description: "Omar can view and edit customer records." },
  { id: "5", group: "Earlier", title: "Weekly export failed", tone: "danger", time: "Mon", read: true, description: "The destination folder no longer exists. Choose another one to start exports again." }
];

export default function NotificationCenterDemo() {
  const [opened, setOpened] = useState("");
  const [items, setItems] = useState(start);
  const next = useRef(0);
  const arrive = () => {
    const at = next.current++;
    setItems(list => [{ ...arrivals[at % arrivals.length]!, id: `new-${at}` }, ...list]);
  };
  const [state, setState] = useState<"ready" | "loading" | "error">("ready");
  return (
    <div className={css.stage}>
      <div className={css.page}>
      <div className={css.bar}>
        <span className={css.name}>Customers</span>
        <NotificationCenter state={state}
          items={items.map(item => item.id === "1" ? { ...item, action: { label: "Open record", onSelect: () => setOpened("Harbor Studio") } } : item)}
          onRetry={() => { setState("loading"); setTimeout(() => setState("ready"), 900); }}
          onReadChange={(ids, read) => setItems(list => list.map(item => ids.includes(item.id) ? { ...item, read } : item))}
          onDismiss={ids => setItems(list => list.filter(item => !ids.includes(item.id)))} />
      </div>
      <ul className={css.records}>{records.map(([name, note]) => <li key={name} aria-current={opened === name || undefined}><span>{name}</span><span>{note}</span></li>)}</ul>
      </div>
      <div className={css.controls}>
        <Button size="sm" variant="secondary" onClick={() => { setState("ready"); arrive(); }}>New update</Button>
        <Button size="sm" variant="ghost" onClick={() => { setItems(start); setState("ready"); setOpened(""); }}>Reset</Button>
        <Button size="sm" variant="ghost" onClick={() => setState("loading")}>Loading</Button>
        <Button size="sm" variant="ghost" onClick={() => setState("error")}>Failed</Button>
      </div>
    </div>
  );
}
```
