# Breadcrumb

Shows where a page sits in a hierarchy and leads back up.

- Name: `breadcrumb`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add breadcrumb
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/breadcrumb.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Breadcrumb } from "@/components/uiframe/Breadcrumb";
```

## Props

```ts
type BreadcrumbProps = {
  /** From the root to the current page, which comes last. */
  items: readonly BreadcrumbItem[];
  /** Folds the middle of a longer path behind a button that opens it in place. */
  maxItems?: number;
  label?: string;
  className?: string;
};

type BreadcrumbItem = {
  label: string;
  href?: string;
  /** Runs when the crumb is chosen. Prevent default to route on the client; without `href` the crumb is a button. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  icon?: ReactNode;
};
```

## Example

Runs as it is after `add breadcrumb --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Home01Icon } from "@hugeicons/core-free-icons";
import { Breadcrumb } from "@/components/uiframe/Breadcrumb";
import { Button } from "@/components/uiframe/Button";
import { glyph } from "@/components/uiframe/core";
import css from "./Breadcrumb.module.css";

const tree = ["Workspace", "Contracts", "2026", "Renewals", "Harbour Row"];

export default function BreadcrumbDemo() {
  const [depth, setDepth] = useState(3);
  return (
    <div className={css.stage}>
      <div className={css.card}>
        <Breadcrumb label="Folder" items={tree.slice(0, depth).map((label, index) => ({
          label, onClick: () => setDepth(index + 1), icon: index === 0 ? <HugeiconsIcon icon={Home01Icon} {...glyph} size={14} /> : undefined
        }))} />
        <Button size="sm" variant="secondary" aria-disabled={depth === tree.length || undefined} onClick={() => setDepth(Math.min(tree.length, depth + 1))}>
          {depth === tree.length ? "Deepest folder" : `Open ${tree[depth]}`}
        </Button>
      </div>
      <div className={css.card}>
        <Breadcrumb label="Folded path" maxItems={3} items={["Help", "Records", "Importing", "Matching rules", "Duplicate emails"].map(label => ({ label, href: "#" + label.toLowerCase().replace(" ", "-") }))} />
      </div>
    </div>
  );
}
```
