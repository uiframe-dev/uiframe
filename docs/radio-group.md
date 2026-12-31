# Radio group

Shows a few mutually exclusive choices at once, each with room for an explanation.

- Name: `radio-group`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add radio-group
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/radio-group.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { RadioGroup } from "@/components/uiframe/RadioGroup";
```

## Props

```ts
type RadioGroupProps = {
  options: readonly (string | RadioGroupOption)[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Name of the group, shown above it. */
  label: ReactNode;
  /** Keeps the name for assistive tech only. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  /** Side by side while there is room, instead of stacked. */
  inline?: boolean;
  /** No edge or fill on the rows, for use inside a surface that already has them. */
  flush?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
};

type RadioGroupOption = { value: string; label: ReactNode; description?: ReactNode; disabled?: boolean };
```

## Example

Runs as it is after `add radio-group --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { RadioGroup } from "@/components/uiframe/RadioGroup";
import css from "./RadioGroup.module.css";

export default function RadioGroupDemo() {
  const [reason, setReason] = useState("");
  return (
    <div className={css.grid}>
      <RadioGroup label="Who can open this record" defaultValue="team" options={[
        { value: "me", label: "Only me", description: "Hidden from lists and search" },
        { value: "team", label: "My team", description: "Everyone in Customer support" },
        { value: "all", label: "Whole workspace", description: "Anyone who can sign in" },
        { value: "link", label: "Anyone with the link", description: "Turned off by an admin", disabled: true }
      ]} />
      <div className={css.stack}>
        <RadioGroup label="Language" defaultValue="English" inline options={["English", "Deutsch", "Türkçe"]} />
        <RadioGroup label="Reason for closing" flush value={reason} onChange={setReason}
          error={reason ? undefined : "Choose a reason to close the ticket"}
          options={["Solved", "Duplicate of another ticket", "No reply from the customer"]} />
      </div>
    </div>
  );
}
```
