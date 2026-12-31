# Expandable card

A one-line summary that opens into its details in place.

- Name: `expandable-card`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add expandable-card
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/expandable-card.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ExpandableCard } from "@/components/uiframe/ExpandableCard";
```

## Props

```ts
type ExpandableCardProps = {
  title: ReactNode;
  /** Summary that is enough on its own while the card is closed. */
  description?: ReactNode;
  /** Icon or avatar before the title. */
  leading?: ReactNode;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Closed width limit in px. Fills its container when left out. */
  width?: number;
  /** Open width limit in px, for details that need more room. */
  expandedWidth?: number;
  className?: string;
};
```

## Example

Runs as it is after `add expandable-card --example`, which also brings its stylesheet and sample data.

```tsx
import { HugeiconsIcon } from "@hugeicons/react";
import { DeliveryTruck01Icon, Invoice01Icon } from "@hugeicons/core-free-icons";
import { ExpandableCard } from "@/components/uiframe/ExpandableCard";
import { glyph } from "@/components/uiframe/core";
import css from "./ExpandableCard.module.css";

const Facts = ({ rows }: { rows: [string, string][] }) => (
  <dl className={css.facts}>{rows.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
);

export default function ExpandableCardDemo() {
  return (
    <div className={css.stage}>
      <ExpandableCard
        defaultOpen width={400} expandedWidth={520} leading={<HugeiconsIcon icon={DeliveryTruck01Icon} {...glyph} size={20} />}
        title="Delivery to Harbour Row" description="Arrives today, 11:00 to 12:00"
      ><Facts rows={[["Carrier", "Own fleet, route 12"], ["Parcels", "2 of 2 loaded"], ["Instructions", "Ring at the side gate, then call the site manager"]]} /></ExpandableCard>
      <ExpandableCard
        width={400} expandedWidth={520} leading={<HugeiconsIcon icon={Invoice01Icon} {...glyph} size={20} />}
        title="Invoice INV-3071" description="€1,240.00, due 14 April"
      ><Facts rows={[["Net", "€1,033.33"], ["VAT", "€206.67"], ["Reference", "Spring order"]]} /></ExpandableCard>
    </div>
  );
}
```
