# Reorderable list

Put a short list in order by dragging a handle or with the keyboard alone.

- Name: `reorderable-list`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add reorderable-list
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/reorderable-list.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ReorderableList } from "@/components/uiframe/ReorderableList";
```

## Props

```ts
type ReorderableListProps<T extends ReorderableListItem = ReorderableListItem> = {
  /** Items in their current order. */
  value?: T[];
  defaultValue?: T[];
  /** Called once with the new order when an item is dropped somewhere else. */
  onChange?: (items: T[]) => void;
  /** Accessible name of the list. */
  label: string;
  /** Shows each item's position. */
  numbered?: boolean;
  disabled?: boolean;
  className?: string;
};

type ReorderableListItem = {
  id: string;
  title: string;
  description?: string;
  /** Between the handle and the text, such as an icon or avatar. */
  leading?: ReactNode;
  /** At the end of the row, such as a badge or button. */
  trailing?: ReactNode;
};
```

## Example

Runs as it is after `add reorderable-list --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Comment01Icon, FileEditIcon, Rocket01Icon, Search01Icon, SourceCodeIcon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/uiframe/Badge";
import { ReorderableList, type ReorderableListItem } from "@/components/uiframe/ReorderableList";
import css from "./ReorderableList.module.css";

const icon = (drawing: typeof Rocket01Icon) => <HugeiconsIcon icon={drawing} size={16} strokeWidth={1.6} aria-hidden />;
const start: ReorderableListItem[] = [
  { id: "search", title: "Fix search in the archive", description: "Results miss closed orders", leading: icon(Search01Icon), trailing: <Badge tone="red">Urgent</Badge> },
  { id: "import", title: "Import customers from a spreadsheet", description: "Map columns, preview, then confirm", leading: icon(SourceCodeIcon), trailing: <Badge tone="blue">Feature</Badge> },
  { id: "copy", title: "Rewrite the empty states", description: "Say what to do next", leading: icon(FileEditIcon) },
  { id: "calls", title: "Call three wholesale customers", description: "Ask how they reorder", leading: icon(Comment01Icon) },
  { id: "release", title: "Prepare the December release", leading: icon(Rocket01Icon) }
];

export default function ReorderableListDemo() {
  const [items, setItems] = useState(start);
  return (
    <div className={css.demo}>
      <ReorderableList label="This week's priorities" value={items} onChange={setItems} numbered />
      <p>Drag a handle, or focus it and press Space, then the arrow keys.</p>
    </div>
  );
}
```
