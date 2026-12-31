# Swipe actions

List rows that reveal quick actions on a horizontal swipe, with the same actions in a menu for mouse and keyboard.

- Name: `swipe-actions`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 12, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add swipe-actions
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/swipe-actions.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SwipeActions } from "@/components/uiframe/SwipeActions";
```

## Props

```ts
type SwipeActionsProps = {
  /** Accessible name of the list. */
  label: string;
  /** `SwipeActionsRow` elements with stable keys. */
  children?: ReactNode;
  /** Shown when there are no rows. */
  placeholder?: ReactNode;
  /** No edge, radius or background, for use inside another surface. */
  flush?: boolean;
  className?: string;
};
```

## Example

Runs as it is after `add swipe-actions --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Archive02Icon, Delete02Icon, Mail01Icon, MailOpen01Icon } from "@hugeicons/core-free-icons";
import { Avatar, type AvatarTone } from "@/components/uiframe/Avatar";
import { Button } from "@/components/uiframe/Button";
import { SwipeActions, SwipeActionsRow } from "@/components/uiframe/SwipeActions";
import css from "./SwipeActions.module.css";

type Message = { id: number; from: string; subject: string; time: string; tone: AvatarTone; unread: boolean };

const inbox: Message[] = [
  { id: 1, from: "Nora Lind", subject: "Signed lease for the second floor", time: "09:41", tone: "blue", unread: true },
  { id: 2, from: "Tomas Vero", subject: "Can we move the stock count to Friday?", time: "08:15", tone: "green", unread: true },
  { id: 3, from: "Aylin Duran", subject: "Photos from the loading dock", time: "Yesterday", tone: "amber", unread: false },
  { id: 4, from: "Peter Okafor", subject: "Revised quote, version 3", time: "Monday", tone: "neutral", unread: false }
];
const icon = { size: 20, strokeWidth: 1.6, "aria-hidden": true } as const;

export default function SwipeActionsDemo() {
  const [messages, setMessages] = useState(inbox);
  const [last, setLast] = useState<{ id: number; text: string; before: Message[] } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const restored = useRef<number | null>(null);

  // Undo goes away once pressed, so focus moves to the menu button of the row it brought back.
  useEffect(() => {
    if (restored.current === null) return;
    const row = wrap.current?.querySelector(`[data-message="${restored.current}"]`)?.closest("li");
    restored.current = null;
    row?.querySelector<HTMLElement>("[data-row-menu]")?.focus({ preventScroll: true });
  }, [messages]);

  function remove(message: Message, verb: string) {
    setLast({ id: message.id, text: `${verb} "${message.subject}"`, before: messages });
    setMessages(list => list.filter(item => item.id !== message.id));
  }

  function undo() {
    if (!last) return;
    restored.current = last.id;
    setMessages(last.before);
    setLast(null);
  }

  return (
    <div ref={wrap} className={css.wrap}>
      <SwipeActions label="Inbox" placeholder={<p className={css.empty}>Nothing left to sort.</p>}>
        {messages.map(message => (
          <SwipeActionsRow
            key={message.id}
            label={message.subject}
            leading={[{
              label: message.unread ? "Read" : "Unread", tone: "accent", stays: true,
              icon: <HugeiconsIcon {...icon} icon={message.unread ? MailOpen01Icon : Mail01Icon} />,
              onSelect: () => setMessages(list => list.map(item => item.id === message.id ? { ...item, unread: !item.unread } : item))
            }]}
            trailing={[
              { label: "Archive", icon: <HugeiconsIcon {...icon} icon={Archive02Icon} />, onSelect: () => remove(message, "Archived") },
              { label: "Delete", tone: "danger", icon: <HugeiconsIcon {...icon} icon={Delete02Icon} />, onSelect: () => remove(message, "Deleted") }
            ]}
          >
            <div className={css.message} data-message={message.id}>
              <Avatar name={message.from} tone={message.tone} decorative />
              <div className={css.text}>
                <div className={css.head}>
                  <p className={css.from} data-unread={message.unread || undefined}>{message.from}</p>
                  {message.unread && <span className={css.new}>New</span>}
                  <span className={css.time}>{message.time}</span>
                </div>
                <p className={css.subject}>{message.subject}</p>
              </div>
            </div>
          </SwipeActionsRow>
        ))}
      </SwipeActions>
      <div className={css.foot}>
        <span role="status">{last ? last.text : "Swipe a row either way, or open its menu."}</span>
        {last && <Button size="sm" variant="ghost" onClick={undo}>Undo</Button>}
      </div>
    </div>
  );
}
```
