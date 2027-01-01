# Sortable data table

Lists records in columns people can sort and select, and folds into rows on phones.

- Name: `sortable-data-table`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add sortable-data-table
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/sortable-data-table.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Records } from "@/components/uiframe/Records";
```

## Props

```ts
type RecordsProps<T> = {
  columns: RecordColumn<T>[];
  rows: T[];
  rowKey: keyof T | ((row: T) => string);
  defaultSort?: Order;
  /** Controlled sort. Pair with manualSort when the server orders the rows. */
  sort?: Order;
  /** Rows arrive already ordered (server-side sorting): show the direction, never reorder locally. */
  manualSort?: boolean;
  onSortChange?: (order: Order) => void;
  /** Makes each row open a record: the first cell becomes a button and the whole row is clickable. */
  onRowOpen?: (row: T, key: string) => void;
  /** Key of the record that is open right now. */
  activeKey?: string | null;
  /** First load: placeholder rows instead of data. Pass a number to choose how many. */
  loading?: boolean | number;
  /** A newer answer is on its way: the current rows dim and a progress line runs. */
  busy?: boolean;
  /** Shown instead of rows: an empty, no-results or error panel. */
  placeholder?: ReactNode;
  footer?: ReactNode;
  /** No border, radius or background, for use inside another surface. */
  flush?: boolean;
  caption?: string;
  emptyMessage?: string;
  selectable?: boolean;
  defaultSelectedKeys?: string[];
  selectedKeys?: string[];
  onSelectionChange?: (selection: string[]) => void;
  /** Total matching rows across pages. Selection and Select all still apply to the visible page. */
  total?: number;
  itemName?: { one: string; other: string };
};

type RecordColumn<T> = {
  key: string;
  label: string;
  width?: string | number;
  numeric?: boolean;
  sortable?: boolean;
  render?: (value: unknown, row: T) => ReactNode;
};

type Order = { key: string; direction: "desc" | "asc" };
```

## Example

Runs as it is after `add sortable-data-table --example`, which also brings its stylesheet and sample data.

```tsx
import { Badge, type BadgeTone } from "@/components/uiframe/Badge";
import { Records, type RecordColumn } from "@/components/uiframe/Records";
import css from "./Records.module.css";

type Project = { id: string; name: string; status: string; budget: number; due: string };
const rows: Project[] = [
  { id: "p1", name: "Warehouse move", status: "On track", budget: 18400, due: "2026-04-12" },
  { id: "p2", name: "Spring catalogue", status: "At risk", budget: 7250, due: "2026-03-28" },
  { id: "p3", name: "Customer portal", status: "On track", budget: 42900, due: "2026-08-03" },
  { id: "p4", name: "Office lease", status: "Blocked", budget: 26000, due: "2026-05-19" },
  { id: "p5", name: "Support handbook", status: "Done", budget: 3100, due: "2026-02-06" }
];
const tones: Record<string, BadgeTone> = { "On track": "blue", "At risk": "amber", Blocked: "red", Done: "green" };
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const columns: RecordColumn<Project>[] = [
  { key: "name", label: "Project", width: "34%" },
  { key: "status", label: "Status", render: value => <Badge tone={tones[String(value)]} dot>{String(value)}</Badge> },
  { key: "budget", label: "Budget", numeric: true, render: value => "$" + Number(value).toLocaleString("en-US") },
  { key: "due", label: "Due", numeric: true, render: value => day.format(new Date(String(value))) }
];

export default function RecordsDemo() {
  return (
    <div className={css.demo}>
      <Records caption="Projects" columns={columns} rows={rows} rowKey="id" selectable defaultSelectedKeys={["p2"]}
        defaultSort={{ key: "due", direction: "asc" }} itemName={{ one: "project", other: "projects" }} />
    </div>
  );
}
```
