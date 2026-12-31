# Search field

Searches a list in place, with a clear button, a busy sign and a keyboard shortcut.

- Name: `search-field`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add search-field
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/search-field.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SearchField } from "@/components/uiframe/SearchField";
```

## Props

```ts
type SearchFieldProps = Omit<ComponentPropsWithRef<"input">, "value" | "defaultValue" | "onChange" | "type"> & {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name. Hidden unless `showLabel` is set. */
  label: string;
  showLabel?: boolean;
  placeholder?: string;
  busy?: boolean;
  /** A single key, e.g. "/", that focuses the field from anywhere on the page. */
  shortcut?: string;
  className?: string;
};
```

## Example

Runs as it is after `add search-field --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { SearchField } from "@/components/uiframe/SearchField";
import css from "./SearchField.module.css";

const people = [
  ["Amara Lindqvist", "Billing"], ["Bruno Castellan", "Support"], ["Chiara Novak", "Design"],
  ["Dana Whitlock", "Operations"], ["Emeka Sorensen", "Support"], ["Farah Dellinger", "Billing"]
];

export default function SearchFieldDemo() {
  const [value, setValue] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(value), value ? 350 : 0);
    return () => clearTimeout(timer);
  }, [value]);
  const found = people.filter(person => person.join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className={css.demo}>
      <SearchField label="Search the team" showLabel name="team-search" maxLength={60} placeholder="Name or team" shortcut="/" value={value} onChange={setValue} busy={value !== query} />
      <ul className={css.list}>
        {found.map(([name, team]) => <li key={name}><span>{name}</span><small>{team}</small></li>)}
        {!found.length && <li><small>Nobody matches “{query.trim()}”</small></li>}
      </ul>
      <span className={css.count} role="status">{found.length} of {people.length} people</span>
      <SearchField label="Search the archive" showLabel value="" onChange={() => {}} disabled placeholder="Off on your current plan" />
    </div>
  );
}
```
