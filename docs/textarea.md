# Textarea

Takes longer text such as notes and comments, and can be resized.

- Name: `textarea`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 5, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add textarea
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/textarea.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Textarea } from "@/components/uiframe/Field";
```

## Props

```ts
type TextareaProps = ComponentPropsWithRef<"textarea"> & { invalid?: boolean };
```

## Example

Runs as it is after `add textarea --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Field, Textarea } from "@/components/uiframe/Field";
import css from "./Textarea.module.css";

const limit = 160;

export default function TextareaDemo() {
  const [note, setNote] = useState("Call before 11. Ask for the loading bay on the north side, not the front desk.");
  const over = note.length - limit;
  return (
    <div className={css.demo}>
      <Field label="Delivery note" htmlFor="area-note" maxLength={limit} hint="The driver sees this on the day."
        error={over > 0 ? `Shorten it by ${over} ${over === 1 ? "character" : "characters"}` : undefined}>
        <Textarea value={note} onChange={event => setNote(event.target.value)} />
      </Field>
      <Field label="Internal comment" marked hint="Only your team sees this.">
        <Textarea rows={3} placeholder="Anything the next person should know" />
      </Field>
    </div>
  );
}
```
