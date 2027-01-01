# Copy button

Copies a key, link or command and confirms it without changing width.

- Name: `copy-button`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 13, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add copy-button
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/copy-button.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { CopyButton } from "@/components/uiframe/CopyButton";
```

## Props

```ts
type CopyButtonProps = {
  /** The text to copy. */
  value: string;
  label?: string;
  copiedLabel?: string;
  failedLabel?: string;
  iconOnly?: boolean;
  /** Drops the word when the nearest size container is 420px wide or less. */
  fold?: boolean;
  variant?: "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  onCopied?: () => void;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};
```

## Example

Runs as it is after `add copy-button --example`, which also brings its stylesheet and sample data.

```tsx
import { CopyButton } from "@/components/uiframe/CopyButton";
import css from "./CopyButton.module.css";

const rows = [
  { name: "Workspace ID", value: "wsp_example_4f81c2" },
  { name: "Webhook address", value: "https://hooks.example.com/v1/intake/4f81c2/orders" },
  { name: "Install command", value: "npm install @example/client" }
];

export default function CopyButtonDemo() {
  return (
    <div className={css.card}>
      <dl className={css.list}>
        {rows.map(row => (
          <div key={row.name}>
            <dt>{row.name}</dt>
            <dd><code title={row.value}>{row.value}</code><CopyButton iconOnly variant="ghost" size="sm" value={row.value} label={`Copy ${row.name.toLowerCase()}`} /></dd>
          </div>
        ))}
      </dl>
      <div className={css.foot}>
        <CopyButton value={rows.map(row => `${row.name}: ${row.value}`).join("\n")} label="Copy all details" copiedLabel="Details copied" />
        <CopyButton value="" label="Copy secret" disabled />
      </div>
    </div>
  );
}
```
