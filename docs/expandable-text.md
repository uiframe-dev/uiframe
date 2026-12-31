# Expandable text

Holds long text to a few lines with a way to read the rest.

- Name: `expandable-text`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add expandable-text
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/expandable-text.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ExpandableText } from "@/components/uiframe/ExpandableText";
```

## Props

```ts
type ExpandableTextProps = {
  /** Text, paragraphs and inline links. All of it stays readable to assistive technology while clamped. */
  children: ReactNode;
  /** Lines visible while closed. */
  lines?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  moreLabel?: string;
  lessLabel?: string;
  className?: string;
};
```

## Example

Runs as it is after `add expandable-text --example`, which also brings its stylesheet and sample data.

```tsx
import { ExpandableText } from "@/components/uiframe/ExpandableText";
import css from "./ExpandableText.module.css";

export default function ExpandableTextDemo() {
  return (
    <div className={css.stage}>
      <section>
        <h3>Handover note</h3>
        <ExpandableText lines={3}>
          <p>The customer moved offices in February and two of the three delivery addresses on file are out of date. Harbour Row is correct; the others were removed from the account but still appear on older invoices.</p>
          <p>They asked for one invoice a month instead of one per order. Billing has agreed, starting with the April cycle. Until then, please keep sending separate invoices and mark each one with the order number.</p>
          <p>If anything about the contract comes up, <a href="#contract">read the summary</a> first.</p>
        </ExpandableText>
      </section>
      <section>
        <h3>Short note</h3>
        <ExpandableText lines={3}>Prefers a call before delivery.</ExpandableText>
      </section>
    </div>
  );
}
```
