# Tree view

Browse folders and nested items, with full arrow-key movement and one gliding selection.

- Name: `tree-view`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add tree-view
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/tree-view.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TreeView } from "@/components/uiframe/TreeView";
```

## Props

```ts
type TreeViewProps = {
  nodes: TreeViewNode[];
  /** Accessible name of the tree. */
  label: string;
  /** Id of the selected node. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (id: string | null) => void;
  /** Ids of the open folders. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Called with the full node when a row is clicked or activated. */
  onOpen?: (node: TreeViewNode) => void;
  /** Drops the edge and background, for use inside another surface. */
  flush?: boolean;
  className?: string;
};

type TreeViewNode = {
  /** Unique across the whole tree. */
  id: string;
  label: string;
  /** Replaces the default folder or file icon. */
  icon?: ReactNode;
  /** Quiet content at the end of the row, such as a count. */
  trailing?: ReactNode;
  /** A node with a children array is a folder, even when the array is empty. */
  children?: TreeViewNode[];
};
```

## Example

Runs as it is after `add tree-view --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { TreeView, type TreeViewNode } from "@/components/uiframe/TreeView";
import css from "./TreeView.module.css";

const nodes: TreeViewNode[] = [
  { id: "contracts", label: "Contracts", trailing: "5", children: [
    { id: "contracts/2026", label: "2026", children: [
      { id: "contracts/2026/lease", label: "Harbour Street lease renewal.pdf" },
      { id: "contracts/2026/courier", label: "Courier agreement.pdf" },
      { id: "contracts/2026/cleaning", label: "Cleaning services.pdf" }
    ] },
    { id: "contracts/archive", label: "Archive", children: [
      { id: "contracts/archive/2024", label: "Printer lease 2024.pdf" },
      { id: "contracts/archive/2023", label: "Storage unit 2023.pdf" }
    ] }
  ] },
  { id: "invoices", label: "Invoices", trailing: "3", children: [
    { id: "invoices/1042", label: "INV-1042.pdf" },
    { id: "invoices/1041", label: "INV-1041.pdf" },
    { id: "invoices/1040", label: "INV-1040.pdf" }
  ] },
  { id: "photos", label: "Site photos", trailing: "0", children: [] },
  { id: "handbook", label: "Staff handbook.docx" },
  { id: "budget", label: "Budget draft.xlsx" }
];

export default function TreeViewDemo() {
  const [selected, setSelected] = useState<string | null>("contracts/2026/courier");
  return (
    <div className={css.demo}>
      <TreeView nodes={nodes} label="Documents" defaultExpanded={["contracts", "contracts/2026"]} value={selected} onChange={setSelected} />
      <p>Selected: <span>{selected ?? "nothing"}</span></p>
    </div>
  );
}
```
