# Filter toolbar

Shows the filters in use as removable chips and adds new ones from a two-step menu.

- Name: `filter-toolbar`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 5, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add filter-toolbar
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/filter-toolbar.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Facets } from "@/components/uiframe/Facets";
```

## Props

```ts
type FacetsProps = {
  filters: readonly Chip[]
  onRemove: (id: string) => void
  onClearAll?: () => void
  addFilter?: Picker
  children?: ReactNode
  /** Sits before the chips, e.g. a search field. */
  leading?: ReactNode
  label?: string
  /** No border, radius, padding or background, for use inside another surface. */
  flush?: boolean
}


type Chip = { id: string; label: string; value?: string }

type Picker = {
  fields: readonly FacetField[]
  onAdd: (chip: Chip, field: FacetField) => void
  label?: string
  align?: 'start' | 'end'
}

type FacetField = { id: string; label: string; options: readonly (string | Choice)[]; icon?: ReactNode }

type Choice = { value: string; label?: string; icon?: ReactNode; hint?: string | number }
```

## Example

Runs as it is after `add filter-toolbar --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CircleIcon, Location01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Facets, type Chip, type FacetField } from "@/components/uiframe/Facets";
import { SearchField } from "@/components/uiframe/SearchField";
import { glyph } from "@/components/uiframe/core";
import css from "./Facets.module.css";

const tickets = [
  { title: "Invoice shows the old address", status: "Open", owner: "Dana", region: "North" },
  { title: "Export stops at row 500", status: "Open", owner: "Emeka", region: "South" },
  { title: "Change the billing contact", status: "Waiting", owner: "Dana", region: "South" },
  { title: "Second login for the warehouse", status: "Closed", owner: "Farah", region: "North" },
  { title: "Refund for a duplicate order", status: "Waiting", owner: "Farah", region: "East" }
];
type Key = "status" | "owner" | "region";
const values = (key: Key) => [...new Set(tickets.map(ticket => ticket[key]))]
  .map(value => ({ value, hint: tickets.filter(ticket => ticket[key] === value).length }));
const fields: FacetField[] = [
  { id: "status", label: "Status", icon: <HugeiconsIcon icon={CircleIcon} {...glyph} />, options: values("status") },
  { id: "owner", label: "Owner", icon: <HugeiconsIcon icon={UserIcon} {...glyph} />, options: values("owner") },
  { id: "region", label: "Region", icon: <HugeiconsIcon icon={Location01Icon} {...glyph} />, options: values("region") }
];

export default function FacetsDemo() {
  const [filters, setFilters] = useState<Chip[]>([
    { id: "status", label: "Status", value: "Open" }, { id: "owner", label: "Owner", value: "Dana" }
  ]);
  const [search, setSearch] = useState("");
  const shown = tickets.filter(ticket => ticket.title.toLowerCase().includes(search.trim().toLowerCase()) && filters.every(filter => ticket[filter.id as Key] === filter.value));

  return (
    <div className={css.demo}>
      <Facets filters={filters} onRemove={id => setFilters(filters.filter(filter => filter.id !== id))} onClearAll={() => setFilters([])}
        addFilter={{ fields, onAdd: chip => setFilters([...filters.filter(filter => filter.id !== chip.id), chip]) }}
        leading={<SearchField label="Search tickets" placeholder="Search tickets" value={search} onChange={setSearch} />} />
      <ul className={css.list}>
        {shown.map(ticket => <li key={ticket.title}><span>{ticket.title}</span><small>{ticket.status}, {ticket.owner}, {ticket.region}</small></li>)}
        {!shown.length && <li><small>No tickets match. Change the search or remove a filter.</small></li>}
      </ul>
    </div>
  );
}
```
