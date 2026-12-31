# JSON viewer

Inspect a JSON payload as a collapsible tree, search it, and copy any value or path.

- Name: `json-viewer`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add json-viewer
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/json-viewer.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { JsonViewer } from "@/components/uiframe/JsonViewer";
```

## Props

```ts
type JsonViewerProps = {
  /** Any JSON value. */
  data: unknown;
  /** Accessible name of the tree. */
  label?: string;
  /** Name of the root in paths, as in event.items[0].id. */
  rootName?: string;
  /** How many levels are open at first. 1 opens the root only. */
  defaultDepth?: number;
  /** Paths of the open branches. */
  expanded?: string[];
  onExpandedChange?: (paths: string[]) => void;
  searchable?: boolean;
  copyable?: boolean;
  /** Children shown at a time in a long array or object. */
  pageSize?: number;
  onCopy?: (copy: JsonViewerCopy) => void;
  maxHeight?: number | string;
  flush?: boolean;
  className?: string;
};

type JsonViewerCopy = { kind: "value" | "path"; path: string; text: string };
```

## Example

Runs as it is after `add json-viewer --example`, which also brings its stylesheet and sample data.

```tsx
import { JsonViewer } from "@/components/uiframe/JsonViewer";

const event = {
  id: "evt_90417",
  type: "order.updated",
  createdAt: "2026-11-22T08:41:07Z",
  live: false,
  attempt: 2,
  order: {
    number: "SO-20418",
    status: "partly_shipped",
    total: 1284.5,
    currency: "EUR",
    discount: null,
    customer: { id: "cus_2041", name: "Northwind Bakery", email: "orders@northwind-bakery.example", "tax-number": "EX-4419920" },
    lines: Array.from({ length: 34 }, (_, index) => ({ sku: `FL-${String(100 + index)}`, name: ["Rye flour 25 kg", "Baking parchment", "Oat flakes 10 kg", "Proofing basket"][index % 4], quantity: 1 + (index * 7) % 12, shipped: index % 3 !== 0 })),
    notes: "Deliver to the side entrance before seven. Call the bakery if the gate is closed."
  },
  previous: { status: "confirmed" },
  warnings: []
};

export default function JsonViewerDemo() {
  return <JsonViewer data={event} rootName="event" label="Webhook payload" defaultDepth={2} pageSize={10} maxHeight={400} />;
}
```
