# Tree table

Compare nested records in columns, with sorting that keeps the hierarchy, linked checkboxes and children loaded on demand.

- Name: `tree-table`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add tree-table
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/tree-table.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TreeTable } from "@/components/uiframe/TreeTable";
```

## Props

```ts
type TreeTableProps<T> = {
  rows: TreeTableRow<T>[];
  /** The first column holds the tree. */
  columns: TreeTableColumn<T>[];
  /** Accessible name of the table. */
  label: string;
  /** Plain text name of a row, used for its checkbox and for announcements. */
  rowLabel: (data: T) => string;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Adds checkboxes. Checking a parent checks everything under it. */
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  sort?: TreeTableSort | null;
  defaultSort?: TreeTableSort | null;
  onSortChange?: (sort: TreeTableSort | null) => void;
  /** Fetches the children of a row marked `hasChildren`. A rejection shows a retry row. */
  loadChildren?: (row: TreeTableRow<T>) => Promise<TreeTableRow<T>[]>;
  /** Called when a row without children is clicked or gets Enter. */
  onOpen?: (row: TreeTableRow<T>) => void;
  /** Caps the height; the header stays pinned while rows scroll. */
  maxHeight?: number | string;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  flush?: boolean;
  className?: string;
};

type TreeTableRow<T> = {
  /** Unique across the whole tree. */
  id: string;
  data: T;
  children?: TreeTableRow<T>[];
  /** Children exist but are not here yet. They are fetched through `loadChildren` on first expand. */
  hasChildren?: boolean;
};

type TreeTableColumn<T> = {
  id: string;
  header: string;
  cell: (data: T) => ReactNode;
  /** Makes the column sortable. Rows are sorted among their siblings, so the hierarchy holds. */
  sortValue?: (data: T) => string | number | null | undefined;
  /** A CSS grid track such as "96px" or "minmax(0, 2fr)". */
  width?: string;
  align?: "start" | "end";
  /** Below this container width the value moves into a caption line under the row name. */
  foldBelow?: number;
};

type TreeTableSort = { column: string; direction: "asc" | "desc" };
```

## Example

Runs as it is after `add tree-table --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, Folder01Icon } from "@hugeicons/core-free-icons";
import { TreeTable, type TreeTableColumn, type TreeTableRow } from "@/components/uiframe/TreeTable";
import css from "./TreeTable.module.css";

type Item = { name: string; folder?: boolean; size: number; owner: string; day: number };

const file = (id: string, name: string, size: number, owner: string, day: number): TreeTableRow<Item> => ({ id, data: { name, size, owner, day } });
const rows: TreeTableRow<Item>[] = [
  { id: "design", data: { name: "Design", folder: true, size: 88.6, owner: "Mina Okafor", day: 21 }, children: [
    file("design/system", "Component sheet.fig", 48.2, "Mina Okafor", 21),
    { id: "design/brand", data: { name: "Brand", folder: true, size: 40.4, owner: "Ruben Hale", day: 14 }, children: [
      file("design/brand/marks", "Marks.svg", .4, "Ruben Hale", 14),
      file("design/brand/photos", "Photo selects.zip", 40, "Ruben Hale", 9)
    ] }
  ] },
  { id: "research", data: { name: "Research", folder: true, size: 12.9, owner: "Ines Varga", day: 18 }, hasChildren: true },
  { id: "exports", data: { name: "Exports", folder: true, size: 204, owner: "Tomas Lind", day: 11 }, hasChildren: true },
  file("plan", "Quarter plan.xlsx", 1.8, "Ines Varga", 20),
  file("notes", "Meeting notes.md", .1, "Tomas Lind", 22)
];

const columns: TreeTableColumn<Item>[] = [
  { id: "name", header: "Name", width: "minmax(0, 2.4fr)", sortValue: item => item.name, cell: item => <><HugeiconsIcon className={css.icon} icon={item.folder ? Folder01Icon : File01Icon} size={16} strokeWidth={1.6} aria-hidden />{item.name}</> },
  { id: "size", header: "Size", width: "88px", align: "end", sortValue: item => item.size, cell: item => `${item.size.toFixed(1)} MB` },
  { id: "owner", header: "Owner", width: "minmax(0, 1.2fr)", foldBelow: 560, sortValue: item => item.owner, cell: item => item.owner },
  { id: "day", header: "Changed", width: "96px", align: "end", foldBelow: 460, sortValue: item => item.day, cell: item => `${item.day} Nov` }
];

export default function TreeTableDemo() {
  const tries = useRef(0);
  const [selected, setSelected] = useState<string[]>(["design/brand/marks"]);

  async function load(row: TreeTableRow<Item>) {
    await new Promise(resolve => setTimeout(resolve, 900));
    // The Exports folder fails the first time, to show the retry row.
    if (row.id === "exports" && tries.current++ === 0) throw new Error("Unavailable");
    return row.id === "exports"
      ? [file("exports/nov", "November export.csv", 122, "Tomas Lind", 11), file("exports/oct", "October export.csv", 82, "Tomas Lind", 2)]
      : [file("research/calls", "Interview notes.docx", 4.6, "Ines Varga", 18), file("research/survey", "Survey answers.csv", 8.3, "Ines Varga", 16)];
  }

  return (
    <div className={css.demo}>
      <TreeTable label="Shared files" rows={rows} columns={columns} rowLabel={item => item.name} selectable
        selected={selected} onSelectedChange={setSelected} defaultExpanded={["design", "design/brand"]} loadChildren={load} maxHeight={440} />
      <p>{selected.length} selected. Open Research to load its files, or Exports to see a failed load.</p>
    </div>
  );
}
```
