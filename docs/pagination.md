# Pagination

Numbered pages for long result sets, with a mark that glides to the current one.

- Name: `pagination`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add pagination
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/pagination.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Pagination } from "@/components/uiframe/Pagination";
```

## Props

```ts
type PaginationProps = {
  /** Current page, 1-based. Clamped to the range. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Pages shown on each side of the current one when there is room. */
  siblings?: number;
  /** Accessible name of the landmark. */
  label?: string;
  disabled?: boolean;
  className?: string;
};
```

## Example

Runs as it is after `add pagination --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Pagination } from "@/components/uiframe/Pagination";
import css from "./Pagination.module.css";

const topics = ["Invoice export", "Password reset", "Seat change", "Import failed", "Tax details", "Refund request", "Domain setup"];
const people = ["Mara Lindqvist", "Tomas Reyes", "Ines Okafor", "Paul Brandt", "Yuki Tanabe"];
const tickets = Array.from({ length: 78 }, (_, index) => ({
  id: "T-" + (4820 - index), topic: topics[(index * 3) % topics.length], person: people[(index * 2 + (index % 7)) % people.length]
}));
const size = 4;

export default function PaginationDemo() {
  const [page, setPage] = useState(6);
  const [few, setFew] = useState(2);
  return (
    <div className={css.stack}>
      <section className={css.card} aria-label="Support tickets">
        <ul className={css.rows}>
          {tickets.slice((page - 1) * size, page * size).map(ticket => (
            <li key={ticket.id}><span>{ticket.topic}</span><span>{ticket.person}</span><span>{ticket.id}</span></li>
          ))}
        </ul>
        <div className={css.foot}>
          <Pagination label="Ticket pages" page={page} pageCount={Math.ceil(tickets.length / size)} onPageChange={setPage} />
        </div>
      </section>
      <div className={css.pair}>
        <div><p className={css.caption}>Few pages</p><Pagination label="Few pages" page={few} pageCount={4} onPageChange={setFew} /></div>
        <div><p className={css.caption}>While loading</p><Pagination label="Disabled pages" page={3} pageCount={5} onPageChange={() => {}} disabled /></div>
      </div>
    </div>
  );
}
```
