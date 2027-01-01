# Inline edit

Text that turns into a field in place, saves on its own and offers a retry when saving fails.

- Name: `inline-edit`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add inline-edit
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/inline-edit.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { InlineEdit } from "@/components/uiframe/InlineEdit";
```

## Props

```ts
type InlineEditProps = {
  /** The saved value. */
  value: string;
  /** Persists the text. Return a promise to show saving and saved; reject it to go back to the old value with a retry. */
  onSave: (next: string) => void | Promise<unknown>;
  /** Accessible name, such as "Project name". */
  label: string;
  /** Returns a message to refuse the text. */
  validate?: (next: string) => string | null | undefined;
  placeholder?: string;
  /** Wraps and grows. Shift+Enter adds a line. */
  multiline?: boolean;
  variant?: "title" | "body";
  /** Element that holds the text, so a title can stay a heading. */
  as?: "span" | "p" | "h1" | "h2" | "h3";
  /** Shown when saving fails. */
  failure?: string;
  disabled?: boolean;
  className?: string;
};
```

## Example

Runs as it is after `add inline-edit --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { InlineEdit } from "@/components/uiframe/InlineEdit";
import css from "./InlineEdit.module.css";

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function InlineEditDemo() {
  const [name, setName] = useState("Autumn supplier review");
  const [about, setAbout] = useState("Compare delivery times, prices and return rates for the six packaging suppliers before we renew the contracts in November.");
  const [code, setCode] = useState("PRJ-0148");
  const tries = useRef(0);
  return (
    <div className={css.card}>
      <InlineEdit as="h3" label="Project name" value={name} validate={next => next ? null : "A project needs a name"}
        onSave={async next => { await wait(900); setName(next); }} />
      <InlineEdit as="p" variant="body" multiline label="Description" value={about} placeholder="Add a description"
        onSave={async next => { await wait(700); setAbout(next); }} />
      <div className={css.fields}>
        <span>Reference (the first save fails, so you can see the retry)</span>
        <InlineEdit variant="body" label="Reference" value={code}
          onSave={async next => { await wait(800); if (tries.current++ % 2 === 0) throw new Error("offline"); setCode(next); }} />
        <span>Owner</span>
        <InlineEdit variant="body" label="Owner" value="Ines Marlowe" disabled onSave={() => {}} />
      </div>
    </div>
  );
}
```
