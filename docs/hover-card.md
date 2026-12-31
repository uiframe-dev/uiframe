# Hover card

Previews a person, record or link on hover without taking over the click.

- Name: `hover-card`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `motion@^15.0.3`
- Files: 5, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add hover-card
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/hover-card.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { HoverCard } from "@/components/uiframe/HoverCard";
```

## Props

```ts
type HoverCardProps = {
  /** The link or button being previewed. */
  children: ReactElement;
  /** Read-only preview. Actions belong behind the trigger itself. `HoverCardProfile` covers people. */
  content: ReactNode;
  side?: Side;
  align?: Align;
  openDelay?: number;
  /** Grace after the pointer leaves, so it can travel into the card. */
  closeDelay?: number;
  className?: string;
};

type Side = "top" | "bottom" | "left" | "right";

type Align = "start" | "center" | "end";
```

## Example

Runs as it is after `add hover-card --example`, which also brings its stylesheet and sample data.

```tsx
import { HoverCard, HoverCardProfile } from "@/components/uiframe/HoverCard";
import css from "./HoverCard.module.css";

export default function HoverCardDemo() {
  return (
    <div className={css.note}>
      <p>
        <HoverCard content={
          <HoverCardProfile
            name="Ines Varga" role="Support lead, Accounts" bio="Looks after renewals and anything that needs a second pair of eyes."
            stats={[{ label: "Open cases", value: 12 }, { label: "Median reply", value: "2 h" }]} meta="Lisbon, 14:20 local time"
          />
        }><button type="button" className={css.link}>Ines Varga</button></HoverCard>
        {" moved this case to Billing."}
      </p>
      <p>
        <HoverCard content={
          <HoverCardProfile name="Tomas Reed" role="Billing specialist" stats={[{ label: "Open cases", value: 5 }, { label: "Median reply", value: "40 min" }]} meta="Working today until 17:00" />
        }><button type="button" className={css.link}>Tomas Reed</button></HoverCard>
        {" took over and called the customer."}
      </p>
      <p>
        <HoverCard side="top" content={
          <dl className={css.facts}>
            <div><dt>Status</dt><dd>Overdue by 6 days</dd></div><div><dt>Amount</dt><dd>€1,240.00</dd></div><div><dt>Sent to</dt><dd>accounts@alderhouse.example</dd></div>
          </dl>
        }><button type="button" className={css.link}>INV-3071</button></HoverCard>
        {" was sent to an old address."}
      </p>
    </div>
  );
}
```
