# Card

Groups one item's picture, text and owner, and can open into a quick look.

- Name: `card`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add card
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/card.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Card } from "@/components/uiframe/Card";
```

## Props

```ts
type CardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title: string;
  description?: ReactNode;
  /** Image or drawing at the top. Give images an alt text, or an empty one when they only decorate. */
  media?: ReactNode;
  /** Small picture before the byline, such as the owner. */
  avatar?: ReactNode;
  meta?: ReactNode;
  /** Short line under the byline, such as "Updated 2 hours ago". Changes are announced politely. */
  status?: string;
  /** Control at the end of the footer. It stays separate from the card's own press. */
  action?: ReactNode;
  /** Content of the quick look. With it the whole card opens into a larger panel. */
  details?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Extra content between the description and the footer. */
  children?: ReactNode;
};
```

## Example

Runs as it is after `add card --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { Card } from "@/components/uiframe/Card";
import css from "./Card.module.css";

/** The room the project is about. */
const room = <img className={css.art} src="https://uiframe.dev/photos/scenes/harbour-room.webp" alt="Meeting room with a long table and a wide window onto the harbour" />;

export default function CardDemo() {
  const [followed, setFollowed] = useState(false);
  return (
    <div className={css.grid}>
      <Card title="Harbour office fit-out" description="New meeting rooms and a quieter open floor." media={room}
        avatar={<span className={css.face}>MC</span>} meta="Maya Chen" status={followed ? "You follow this project" : "Updated 2 hours ago"}
        action={<Button size="sm" variant="secondary" aria-pressed={followed} onClick={() => setFollowed(!followed)}>{followed ? "Following" : "Follow"}</Button>}
        details={
          <dl className={css.facts}>
            <div><dt>Budget</dt><dd>$84,000</dd></div>
            <div><dt>Handover</dt><dd>18 September</dd></div>
            <div><dt>Open question</dt><dd>Which of the two glass partitions fits the fire plan?</dd></div>
          </dl>
        } />
      <Card title="Return policy" description="Customers have 30 days to send an item back. Opened items get store credit."
        avatar={<span className={css.face}>JO</span>} meta="Jonas Okafor" status="Reviewed in May">
        <ul className={css.points}>
          <li>Free returns by post or in store</li>
          <li>Refunds go back to the original payment method</li>
          <li>Made-to-order pieces cannot be returned</li>
        </ul>
      </Card>
    </div>
  );
}
```
