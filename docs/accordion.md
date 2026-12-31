# Accordion

Stacked sections that open in place, one at a time or several together.

- Name: `accordion`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add accordion
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/accordion.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Accordion } from "@/components/uiframe/Accordion";
```

## Props

```ts
type AccordionProps = {
  items: readonly AccordionItem[];
  /** Values of the open sections. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (value: readonly string[]) => void;
  /** Lets several sections stay open. By default opening one closes the other. */
  multiple?: boolean;
  /** "lg" suits a page of questions, "md" a panel. */
  size?: "md" | "lg";
  /** Level of the headings that wrap the row buttons. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
};

type AccordionItem = {
  value: string;
  title: ReactNode;
  content: ReactNode;
  /** Quiet text at the end of the row, such as a count or status. */
  note?: ReactNode;
  disabled?: boolean;
};
```

## Example

Runs as it is after `add accordion --example`, which also brings its stylesheet and sample data.

```tsx
import { Accordion } from "@/components/uiframe/Accordion";
import css from "./Accordion.module.css";

export default function AccordionDemo() {
  return (
    <div className={css.stage}>
      <Accordion
        defaultValue={["edit"]}
        items={[
          { value: "edit", title: "What happens if two people edit the same record?", content: "The second person sees what changed and chooses which version to keep. Nothing is overwritten without asking." },
          { value: "undo", title: "Can I undo an import?", content: "Yes, for 30 days. Open the import from the activity log and choose Undo. Records edited since then are listed first so you can check them." },
          { value: "export", title: "Which formats can I export?", content: "CSV and JSON. Filters and column order carry over to the file." }
        ]}
      />
      <div className={css.panel}>
        <Accordion
          multiple defaultValue={["access"]}
          items={[
            { value: "access", title: "Access", note: "3 people", content: "Mara and Ines can edit. Tomas can view." },
            { value: "fields", title: "Required fields", note: "2 fields", content: "Name and email must be filled before a record can be saved." },
            { value: "billing", title: "Billing", note: "Owner only", content: "", disabled: true }
          ]}
        />
      </div>
    </div>
  );
}
```
