# Card stack

Decide on items one at a time by throwing a card left or right, with undo.

- Name: `card-stack`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add card-stack
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/card-stack.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { CardStack } from "@/components/uiframe/CardStack";
```

## Props

```ts
type CardStackProps<T> = {
  /** Cards in order; the first is on top. */
  items: T[];
  getKey: (item: T) => string;
  /** Short plain name, used in labels and announcements. */
  getLabel: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onDecide?: (item: T, side: CardStackSide) => void;
  onUndo?: (item: T, side: CardStackSide) => void;
  onReset?: () => void;
  /** Names of the two actions, on the buttons and on the card while it is dragged. */
  actions?: { left: string; right: string };
  /** Accessible name of the stack. */
  label: string;
  /** Shown once every card is decided. Gets the decisions and a way to start over. */
  renderEmpty?: (decisions: CardStackDecision<T>[], reset: () => void) => ReactNode;
  className?: string;
};

type CardStackSide = "left" | "right";

type CardStackDecision<T> = { item: T; side: CardStackSide };
```

## Example

Runs as it is after `add card-stack --example`, which also brings its stylesheet and sample data.

```tsx
import { Button } from "@/components/uiframe/Button";
import { CardStack } from "@/components/uiframe/CardStack";
import css from "./CardStack.module.css";

const requests = [
  { id: "r1", name: "Lena Brandt", role: "Weekend baker", facts: [["Experience", "6 years"], ["Starts", "1 December"], ["Hours", "16 a week"]] },
  { id: "r2", name: "Omar Reyes", role: "Delivery driver", facts: [["Experience", "3 years"], ["Starts", "Right away"], ["Hours", "32 a week"]] },
  { id: "r3", name: "Priya Nair", role: "Shop manager", facts: [["Experience", "9 years"], ["Starts", "15 January"], ["Hours", "40 a week"]] },
  { id: "r4", name: "Jonas Falk", role: "Apprentice baker", facts: [["Experience", "New to baking"], ["Starts", "1 February"], ["Hours", "24 a week"]] },
  { id: "r5", name: "Clara Weiss", role: "Pastry chef", facts: [["Experience", "11 years"], ["Starts", "4 January"], ["Hours", "38 a week"]] }
];

export default function CardStackDemo() {
  return (
    <CardStack
      label="Applications" items={requests} getKey={item => item.id} getLabel={item => item.name}
      actions={{ left: "Pass", right: "Shortlist" }}
      renderCard={item => (
        <div className={css.card}>
          <span className={css.mark} aria-hidden="true">{item.name.split(" ").map(part => part[0]).join("")}</span>
          <h3>{item.name}</h3>
          <p>{item.role}</p>
          <dl>{item.facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
        </div>
      )}
      renderEmpty={(decisions, reset) => (
        <>
          <p>{decisions.filter(entry => entry.side === "right").length} of {decisions.length} shortlisted</p>
          <Button variant="secondary" size="sm" onClick={reset}>Review again</Button>
        </>
      )}
    />
  );
}
```
