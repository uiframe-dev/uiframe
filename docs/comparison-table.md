# Comparison table

Options side by side, feature by feature, with a switch that leaves only the differences.

- Name: `comparison-table`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 13, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add comparison-table
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/comparison-table.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ComparisonTable } from "@/components/uiframe/ComparisonTable";
```

## Props

```ts
type ComparisonTableProps = {
  title?: ReactNode;
  description?: ReactNode;
  columns: readonly ComparisonTableColumn[];
  sections: readonly ComparisonTableSection[];
  /** Hides rows where every shown option has the same value. */
  differencesOnly?: boolean;
  defaultDifferencesOnly?: boolean;
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void;
  /** The other option shown when there is only room for two. */
  compareWith?: string;
  defaultCompareWith?: string;
  onCompareWithChange?: (id: string) => void;
  /** Shown under the highlighted column. */
  action?: CtaSectionActionConfig;
  /** Height of a fixed site header, so the column names stop below it. */
  stickyTop?: number;
  /** Scrolls the rows inside the block instead of the page. */
  maxHeight?: number | string;
  className?: string;
};

type ComparisonTableColumn = {
  id: string;
  name: string;
  caption?: ReactNode;
  /** Marks the option the table argues for. It gets the tinted column and the action. */
  highlight?: boolean;
};

type ComparisonTableSection = { id: string; title: string; rows: readonly ComparisonTableRow[] };

type ComparisonTableRow = {
  id: string;
  feature: string;
  hint?: ReactNode;
  /** By column id. A missing value counts as not included. */
  values: Readonly<Record<string, ComparisonTableValue>>;
};

type ComparisonTableValue = boolean | "partial" | (string & {}) | { value: boolean | "partial" | (string & {}); note: string };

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

Runs as it is after `add comparison-table --example`, which also brings its stylesheet and sample data.

```tsx
import { ComparisonTable, type ComparisonTableColumn, type ComparisonTableSection } from "@/components/uiframe/ComparisonTable";
import css from "./ComparisonTable.module.css";

const columns: ComparisonTableColumn[] = [
  { id: "app", name: "Ledgerling", caption: "Example product", highlight: true },
  { id: "sheet", name: "Spreadsheet", caption: "Shared file" },
  { id: "custom", name: "Custom build", caption: "Your own code" }
];
const sections: ComparisonTableSection[] = [
  { id: "work", title: "Daily work", rows: [
    { id: "search", feature: "Search and filters", values: { app: true, sheet: true, custom: true } },
    { id: "conflict", feature: "Edit conflicts", hint: "Two people save at once", values: { app: true, sheet: { value: "partial", note: "Cell by cell" }, custom: false } },
    { id: "views", feature: "Saved views", values: { app: true, sheet: "partial", custom: false } },
    { id: "phone", feature: "Phone layout", values: { app: true, sheet: "partial", custom: "partial" } }
  ] },
  { id: "control", title: "Control", rows: [
    { id: "roles", feature: "Roles", values: { app: "3 roles", sheet: "2 roles", custom: "Any" } },
    { id: "history", feature: "Change history", values: { app: true, sheet: true, custom: false } },
    { id: "export", feature: "CSV export", values: { app: true, sheet: true, custom: true } },
    { id: "logic", feature: "Custom rules", values: { app: false, sheet: "partial", custom: true } }
  ] }
];

export default function ComparisonTableDemo() {
  return (
    <div className={css.frame}>
      <ComparisonTable title="Three ways to keep records" description="An illustrative comparison with an invented product." columns={columns} sections={sections}
        action={{ label: "Try it", onClick: () => new Promise(resolve => setTimeout(resolve, 900)) }} maxHeight="min(500px, 72vh)" />
    </div>
  );
}
```
