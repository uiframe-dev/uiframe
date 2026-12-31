# Mention input

A message box where @people and #channels become single tokens that keep their ids.

- Name: `mention-input`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add mention-input
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/mention-input.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { MentionInput } from "@/components/uiframe/MentionInput";
```

## Props

```ts
type MentionInputProps = {
  /** Accessible name of the field. */
  label: string;
  value?: MentionInputValue;
  defaultValue?: MentionInputValue;
  onChange?: (value: MentionInputValue) => void;
  /** Offered after @. */
  people?: readonly MentionInputPerson[];
  /** Offered after #. */
  channels?: readonly MentionInputChannel[];
  onMention?: (mention: MentionInputMention) => void;
  /** With this set, Enter sends and Shift+Enter adds a line. */
  onSubmit?: (value: MentionInputValue) => void;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
  maxSuggestions?: number;
  /** Row under the text inside the same shell, for a send button or tools. */
  footer?: ReactNode;
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
  /** Submits the text with each mention written as <@id> or <#id>. */
  name?: string;
  "aria-describedby"?: string;
  className?: string;
  ref?: Ref<MentionInputHandle>;
};

type MentionInputValue = { text: string; mentions: MentionInputMention[] };

type MentionInputMention = { kind: MentionInputKind; id: string; label: string; start: number; end: number };

type MentionInputKind = "person" | "channel";

type MentionInputPerson = { id: string; name: string; role?: string; avatar?: string };

type MentionInputChannel = { id: string; name: string; description?: string; members?: number };

type MentionInputHandle = {
  focus: () => void;
  /** Types text at the caret, on the browser's own undo stack. */
  insert: (text: string) => void;
  /** Types @ or # at the caret, for a toolbar button. */
  open: (kind: MentionInputKind) => void;
  textarea: HTMLTextAreaElement | null;
};
```

## Example

Runs as it is after `add mention-input --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AtIcon, HashtagIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { MentionInput, mentionInputSerialize, type MentionInputHandle, type MentionInputValue } from "@/components/uiframe/MentionInput";
import css from "./MentionInput.module.css";

const people = [
  { id: "u1", name: "Maren Holt", role: "Operations lead" }, { id: "u2", name: "Tomas Reyk", role: "Purchasing" },
  { id: "u3", name: "Ines Marlowe", role: "Project owner" }, { id: "u4", name: "Marcus Adeyemi", role: "Warehouse" },
  { id: "u5", name: "Renée Walden", role: "Finance" }, { id: "u6", name: "Yuki Sorensen", role: "Support" }
];
const channels = [
  { id: "c1", name: "supplier-review", description: "Contracts and quotes", members: 14 },
  { id: "c2", name: "warehouse", description: "Daily shipping notes", members: 32 }, { id: "c3", name: "returns", members: 9 }
];
const start = "@Maren Holt can you check the return rates in #returns before Friday?";
const first: MentionInputValue = {
  text: start,
  mentions: [
    { kind: "person", id: "u1", label: "Maren Holt", start: 0, end: 11 },
    { kind: "channel", id: "c3", label: "returns", start: start.indexOf("#"), end: start.indexOf("#") + 8 }
  ]
};

export default function MentionInputDemo() {
  const [value, setValue] = useState(first);
  const [posts, setPosts] = useState<MentionInputValue[]>([]);
  const box = useRef<MentionInputHandle>(null);
  function post(next: MentionInputValue) {
    if (!next.text.trim()) return;
    setPosts(old => [...old.slice(-1), next]);
    setValue({ text: "", mentions: [] });
    box.current?.focus();
  }
  return (
    <div className={css.thread}>
      <div className={css.note}>
        <strong>Ines Marlowe</strong>
        <p>The new supplier quotes are in. Who can take the first look?</p>
      </div>
      {posts.map((item, index) => (
        <div key={index} className={css.note}>
          <strong>You</strong>
          <p>{item.text}</p>
          <code>{mentionInputSerialize(item)}</code>
        </div>
      ))}
      <MentionInput ref={box} label="Comment" placeholder="Write a comment, @ for people, # for channels" people={people} channels={channels}
        value={value} onChange={setValue} onSubmit={post}
        footer={<>
          <Button variant="ghost" size="sm" iconOnly aria-label="Mention a person" onClick={() => box.current?.open("person")}><HugeiconsIcon icon={AtIcon} size={16} strokeWidth={1.6} aria-hidden /></Button>
          <Button variant="ghost" size="sm" iconOnly aria-label="Link a channel" onClick={() => box.current?.open("channel")}><HugeiconsIcon icon={HashtagIcon} size={16} strokeWidth={1.6} aria-hidden /></Button>
          <Button size="sm" className={css.push} disabled={!value.text.trim()} onClick={() => post(value)}>Comment</Button>
        </>} />
    </div>
  );
}
```
