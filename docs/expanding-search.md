# Expanding search

A search button that grows into a field with grouped results, for headers with little room.

- Name: `expanding-search`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add expanding-search
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/expanding-search.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ExpandingSearch } from "@/components/uiframe/ExpandingSearch";
```

## Props

```ts
type ExpandingSearchProps = {
  /** Names the button, the field and the results, such as "Search projects". */
  label: string;
  items: readonly ExpandingSearchItem[];
  onSelect: (item: ExpandingSearchItem) => void;
  /** Shown before anything is typed, such as recent searches. */
  suggestions?: readonly ExpandingSearchItem[];
  suggestionsLabel?: string;
  placeholder?: string;
  /** For results that come from a server: pass new `items` as the query changes. */
  onQueryChange?: (query: string) => void;
  /** Shows a spinner while results are on their way. */
  busy?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Widest the field grows, never past its container. */
  expandedWidth?: number;
  maxResults?: number;
  /** Where the button sits. The field grows away from that edge. */
  anchor?: "start" | "center" | "end";
  emptyHint?: string;
  className?: string;
};

type ExpandingSearchItem = {
  id: string;
  title: string;
  meta?: string;
  /** Results with the same group sit under one heading. */
  group?: string;
  icon?: ReactNode;
  /** Extra words that find this item. */
  keywords?: readonly string[];
};
```

## Example

Runs as it is after `add expanding-search --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { File02Icon, Folder01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { ExpandingSearch, type ExpandingSearchItem } from "@/components/uiframe/ExpandingSearch";
import css from "./ExpandingSearch.module.css";

const icon = (shape: typeof Folder01Icon) => <HugeiconsIcon icon={shape} size={16} strokeWidth={1.6} />;
const items: ExpandingSearchItem[] = [
  { id: "p1", title: "Warehouse move", group: "Projects", meta: "Updated today", icon: icon(Folder01Icon), keywords: ["logistics"] },
  { id: "p2", title: "Supplier review", group: "Projects", meta: "Updated on Tuesday", icon: icon(Folder01Icon) },
  { id: "p3", title: "Returns portal", group: "Projects", meta: "Updated last week", icon: icon(Folder01Icon), keywords: ["refund"] },
  { id: "d1", title: "Packing guidelines", group: "Documents", meta: "Warehouse move", icon: icon(File02Icon) },
  { id: "d2", title: "Return rates by region", group: "Documents", meta: "Returns portal", icon: icon(File02Icon) },
  { id: "d3", title: "Supplier contract template", group: "Documents", meta: "Supplier review", icon: icon(File02Icon) },
  { id: "u1", title: "Renée Walden", group: "People", meta: "Operations", icon: icon(UserIcon) },
  { id: "u2", title: "Tomas Reyk", group: "People", meta: "Purchasing", icon: icon(UserIcon) }
];

export default function ExpandingSearchDemo() {
  const [picked, setPicked] = useState<ExpandingSearchItem | null>(null);
  // On a narrow header the title steps aside while the search is open, so the field gets the whole bar.
  const [searching, setSearching] = useState(false);
  return (
    <div className={css.app}>
      <div className={css.bar} data-searching={searching || undefined}>
        <strong>Workspace</strong>
        <ExpandingSearch label="Search workspace" placeholder="Search workspace" items={items}
          suggestions={[items[0], items[4], items[6]]} onSelect={setPicked} onExpandedChange={setSearching} />
      </div>
      <div className={css.body}>
        <p>{picked ? picked.title : "Nothing open yet"}</p>
        <p>{picked ? `${picked.group}, ${picked.meta}` : "Open the search and try “ret” or “renee”"}</p>
      </div>
      <div className={css.small}>
        <span>Team</span>
        <ExpandingSearch label="Search people" items={items.filter(item => item.group === "People")} anchor="start" expandedWidth={260} onSelect={setPicked} />
      </div>
    </div>
  );
}
```
