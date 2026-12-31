# Chat thread

A conversation with grouped messages, reactions, read receipts, typing and a composer that takes files.

- Name: `chat-thread`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add chat-thread
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/chat-thread.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ChatThread } from "@/components/uiframe/ChatThread";
```

## Props

```ts
type ChatThreadProps = {
  /** Oldest first. */
  messages: ChatThreadMessage[];
  people: ChatThreadPerson[];
  /** Id of the person looking at the thread. Their messages sit on the right. */
  viewer: string;
  /** Accessible name of the conversation. */
  label?: string;
  /** Ids of the people who are typing. */
  typing?: string[];
  /** The last message each person has read, by person id. */
  readBy?: Record<string, string>;
  /** Sends the composer's text and files. Without it the thread is read only. */
  onSend?: (draft: ChatThreadDraft) => void;
  /** Adds or removes the viewer's reaction. Without it reactions are read only. */
  onReact?: (messageId: string, reactionId: string) => void;
  onRetry?: (messageId: string) => void;
  reactions?: ChatThreadReaction[];
  placeholder?: string;
  attachments?: boolean;
  /** File types the attach button offers, as on a native file input. */
  accept?: string;
  /** Reference time for "Today" and "Yesterday", in epoch milliseconds. */
  now?: number;
  timeZone?: string;
  locale?: string;
  empty?: ReactNode;
  flush?: boolean;
  className?: string;
};

type ChatThreadMessage = {
  id: string;
  /** Id of the person who wrote it. */
  author: string;
  text: string;
  /** ISO string or epoch milliseconds. */
  at: string | number;
  /** Delivery state of the viewer's own message. */
  status?: "sending" | "sent" | "delivered" | "failed";
  files?: ChatThreadFile[];
  /** Who reacted, by reaction id. */
  reactions?: { id: string; people: string[] }[];
};

type ChatThreadFile = { name: string; /** Bytes. */ size?: number; href?: string; /** Preview address for a picture. */ image?: string };

type ChatThreadPerson = { id: string; name: string; /** Image address. Initials show without one. */ avatar?: string };

type ChatThreadDraft = { text: string; files: File[] };

type ChatThreadReaction = { id: string; label: string; icon: typeof Tick02Icon };
```

## Example

Runs as it is after `add chat-thread --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { ChatThread, type ChatThreadMessage } from "@/components/uiframe/ChatThread";
import css from "./ChatThread.module.css";

const people = [{ id: "me", name: "Alex Moreau" }, { id: "mina", name: "Mina Okafor" }, { id: "ruben", name: "Ruben Hale" }];
const now = Date.parse("2026-11-22T14:30:00Z");
const at = (time: string, day = 22) => `2026-11-${day}T${time}:00Z`;

const start: ChatThreadMessage[] = [
  { id: "1", author: "ruben", at: at("16:02", 21), text: "The bakery asked if we can bring Monday's delivery forward." },
  { id: "2", author: "me", at: at("16:09", 21), text: "How early do they need it?", status: "delivered" },
  { id: "3", author: "ruben", at: at("09:12"), text: "Before seven. They open the side entrance at half past six." },
  { id: "4", author: "ruben", at: at("09:13"), text: "Here is the route they suggested.", files: [{ name: "Side entrance route.pdf", size: 248_000 }], reactions: [{ id: "like", people: ["me", "mina"] }] },
  { id: "5", author: "me", at: at("09:20"), text: "That works. I'll move it to the first van.", status: "delivered", reactions: [{ id: "love", people: ["mina"] }] },
  { id: "6", author: "me", at: at("09:21"), text: "Mina, can you update the order?", status: "delivered" },
  { id: "7", author: "mina", at: at("09:31"), text: "Done. The driver has the new time and the gate code." },
  { id: "8", author: "me", at: at("09:33"), text: "Thank you both.", status: "failed" }
];
const replies = ["Good, I'll let them know.", "Noted. Anything else for Monday?", "Thanks, that answers it."];

export default function ChatThreadDemo() {
  const [messages, setMessages] = useState(start);
  const [typing, setTyping] = useState<string[]>([]);
  const [readBy, setReadBy] = useState<Record<string, string>>({ mina: "6", ruben: "5" });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const turn = useRef(0);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (delay: number, run: () => void) => { timers.current.push(setTimeout(run, delay)); };
  const mark = (id: string, status: ChatThreadMessage["status"]) => setMessages(list => list.map(item => item.id === id ? { ...item, status } : item));

  function deliver(id: string) {
    later(700, () => mark(id, "delivered"));
    later(1500, () => { setReadBy(seen => ({ ...seen, ruben: id })); setTyping(["ruben"]); });
    later(3400, () => {
      setTyping([]);
      const text = replies[turn.current++ % replies.length];
      setMessages(list => [...list, { id: `${id}-reply`, author: "ruben", at: now + list.length * 1000, text }]);
    });
  }

  return (
    <div className={css.demo}>
      <ChatThread
        label="Monday delivery" messages={messages} people={people} viewer="me" now={now} typing={typing} readBy={readBy}
        onSend={({ text, files }) => {
          const id = `sent-${messages.length}`;
          setMessages([...messages, { id, author: "me", at: now + messages.length * 1000, text, status: "sending", files: files.map(file => ({ name: file.name, size: file.size })) }]);
          deliver(id);
        }}
        onRetry={id => { mark(id, "sending"); deliver(id); }}
        onReact={(id, reaction) => setMessages(list => list.map(item => {
          if (item.id !== id) return item;
          const given = item.reactions ?? [], entry = given.find(one => one.id === reaction);
          if (!entry) return { ...item, reactions: [...given, { id: reaction, people: ["me"] }] };
          const next = entry.people.includes("me") ? entry.people.filter(person => person !== "me") : [...entry.people, "me"];
          return { ...item, reactions: given.map(one => one === entry ? { ...one, people: next } : one) };
        }))}
      />
    </div>
  );
}
```
