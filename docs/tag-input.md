# Tag input

Collects a free-form list of short values, one tag at a time or pasted together.

- Name: `tag-input`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add tag-input
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/tag-input.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TagInput } from "@/components/uiframe/TagInput";
```

## Props

```ts
type TagInputProps = {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (value: string[]) => void;
  /** Draws the label, hint and error around the control. Leave it out to place the control in your own `Field`. */
  label?: string;
  hint?: ReactNode;
  error?: ReactNode;
  placeholder?: string;
  /** Return a message to refuse a tag, or undefined to accept it. */
  validate?: (tag: string) => string | undefined;
  /** The most tags the field takes. */
  max?: number;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Submits one entry per tag with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "data-autofocus"?: string | boolean;
};
```

## Example

Runs as it is after `add tag-input --example`, which also brings its stylesheet and sample data.

```tsx
import { TagInput } from "@/components/uiframe/TagInput";
import css from "./TagInput.module.css";

export default function TagInputDemo() {
  return (
    <div className={css.stack}>
      <TagInput label="Labels" defaultValue={["wholesale", "net 30", "priority"]} hint="Press Enter or comma to add a label" />
      <TagInput label="Invite people" placeholder="name@company.com" max={5}
        validate={tag => /^\S+@\S+\.\S+$/.test(tag) ? undefined : `${tag} is not an email address`}
        hint="Paste a list to add everyone at once, up to 5" />
      <TagInput label="Synced from billing" defaultValue={["annual", "invoice"]} disabled />
    </div>
  );
}
```
