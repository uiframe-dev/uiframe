# FAQ section

Common questions answered in place, as one list, grouped by topic or searchable.

- Name: `faq-section`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 12, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add faq-section
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/faq-section.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { FaqSection } from "@/components/uiframe/FaqSection";
```

## Props

```ts
type FaqSectionProps = {
  variant?: FaqSectionVariant;
  title?: ReactNode;
  description?: ReactNode;
  items: readonly FaqSectionItem[];
  /** Lets several answers stay open. */
  multiple?: boolean;
  /** Ids of the open answers. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (open: readonly string[]) => void;
  topic?: string;
  defaultTopic?: string;
  onTopicChange?: (topic: string) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** A way out for whoever did not find an answer. */
  contact?: { title: ReactNode; description?: ReactNode; action: CtaSectionActionConfig };
  className?: string;
};

type FaqSectionVariant = "accordion" | "columns" | "search";

type FaqSectionItem = {
  /** Defaults to the question. */
  id?: string;
  question: string;
  answer: ReactNode;
  /** A small mark before the question. */
  icon?: ReactNode;
  /** Groups questions in the columns layout. */
  topic?: string;
  /** What the search looks through when `answer` is not plain text. */
  keywords?: string;
};

type CtaSectionActionConfig = {
  label: string;
  href?: string;
  /** Opens the link in a new tab. */
  external?: boolean;
  /** On a button, a returned promise shows the loading state until it settles. On a link, call
   *  `event.preventDefault()` to hand navigation to a router. */
  onClick?: (event: MouseEvent<HTMLElement>) => unknown;
};
```

## Example

Runs as it is after `add faq-section --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Archive02Icon, CloudOffIcon, FileImportIcon, UserMultiple02Icon, Copy01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { glyph } from "@/components/uiframe/core";
import { FaqSection, type FaqSectionItem, type FaqSectionVariant } from "@/components/uiframe/FaqSection";
import { Segmented } from "@/components/uiframe/Field";
import css from "./FaqSection.module.css";

const sign = (icon: typeof Copy01Icon) => <HugeiconsIcon icon={icon} {...glyph} size={18} />;
const signs = [UserMultiple02Icon, CloudOffIcon, Archive02Icon, FileImportIcon, Copy01Icon].map(sign);
const items: FaqSectionItem[] = [
  { topic: "Records", question: "Can two people edit the same record?", answer: "Yes. If someone saves while you are editing, you see both versions and choose which one to keep. Nothing is overwritten silently." },
  { topic: "Records", question: "What happens when a save fails?", answer: "Your edits stay in the form. Fix the connection and press Try again; you don't need to type anything twice." },
  { topic: "Records", question: "Can I undo a deletion?", answer: "Deleted records move to the archive first. An admin can restore them from there." },
  { topic: "Imports", question: "Which files can I import?", answer: "CSV files with a header row. You match each column to a field and see a preview before anything is saved." },
  { topic: "Imports", question: "How are duplicates handled?", answer: "Rows with an email address that already exists are listed separately, so you can skip or merge them." },
  { topic: "Access", question: "Who can see a record?", answer: "Everyone in the workspace can view records. Only editors and admins can change them." },
  { topic: "Access", question: "Can I give someone read-only access?", answer: "Yes. Invite them as a viewer. They can search, filter and open records but not save changes." }
];

export default function FaqSectionDemo() {
  const [variant, setVariant] = useState<string>("accordion");
  const [asked, setAsked] = useState(false);
  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={variant} onChange={setVariant}
          options={[{ value: "accordion", label: "List" }, { value: "columns", label: "Topics" }, { value: "search", label: "Search" }]} />
      </div>
      <div className={css.frame}>
        <FaqSection key={variant} variant={variant as FaqSectionVariant} items={variant === "accordion" ? items.slice(0, 5).map((item, index) => ({ ...item, icon: signs[index] })) : items}
          title={variant === "columns" ? "Good questions" : undefined} description="How records, imports and access work."
          contact={{ title: "Still stuck?", description: "Tell us what you tried.", action: { label: asked ? "Demo only" : "Contact us", onClick: () => setAsked(true) } }} />
      </div>
    </div>
  );
}
```
