# Reactions

A row of reaction counts people can join with one press, with a small picker for adding a new one.

- Name: `reactions`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 7, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add reactions
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/reactions.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Reactions } from "@/components/uiframe/Reactions";
```

## Props

```ts
type ReactionsProps = {
  /** Every reaction the picker offers, in order. */
  options: readonly ReactionsOption[];
  value?: readonly ReactionsCount[];
  defaultValue?: readonly ReactionsCount[];
  onChange?: (value: readonly ReactionsCount[], change: { id: string; mine: boolean }) => void;
  /** Accessible name of the bar. */
  label?: string;
  disabled?: boolean;
  className?: string;
};

type ReactionsOption = {
  id: string;
  /** What the reaction means, in a word or two. */
  label: string;
  /** An icon or an emoji. An icon takes the text colour and fills in once the viewer has joined. */
  symbol: ReactNode;
};

type ReactionsCount = {
  id: string;
  /** Everyone who chose it, the viewer included. */
  count: number;
  /** The viewer is one of them. */
  mine: boolean;
};
```

## Example

Runs as it is after `add reactions --example`, which also brings its stylesheet and sample data.

```tsx
import { HugeiconsIcon } from "@hugeicons/react";
import { Clapping01Icon, EyeIcon, FavouriteIcon, HandPrayerIcon, Idea01Icon, PartyPopperIcon, SmileIcon, ThumbsUpIcon } from "@hugeicons/core-free-icons";
import { Avatar } from "@/components/uiframe/Avatar";
import { Reactions, type ReactionsCount, type ReactionsOption } from "@/components/uiframe/Reactions";
import css from "./Reactions.module.css";

const icon = (mark: typeof EyeIcon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.7} />;
const options: ReactionsOption[] = [
  { id: "agree", label: "Agree", symbol: icon(ThumbsUpIcon) },
  { id: "love", label: "Love it", symbol: icon(FavouriteIcon) },
  { id: "celebrate", label: "Celebrate", symbol: icon(PartyPopperIcon) },
  { id: "applaud", label: "Well done", symbol: icon(Clapping01Icon) },
  { id: "laugh", label: "Funny", symbol: icon(SmileIcon) },
  { id: "idea", label: "Good idea", symbol: icon(Idea01Icon) },
  { id: "look", label: "Looking into it", symbol: icon(EyeIcon) },
  { id: "thanks", label: "Thank you", symbol: icon(HandPrayerIcon) }
];
const first: ReactionsCount[] = [{ id: "agree", count: 6, mine: true }, { id: "celebrate", count: 3, mine: false }, { id: "applaud", count: 12, mine: false }, { id: "idea", count: 2, mine: false }, { id: "look", count: 1, mine: true }];
const second: ReactionsCount[] = [{ id: "thanks", count: 1, mine: true }];

export default function ReactionsDemo() {
  return (
    <div className={css.thread}>
      <article className={css.post}>
        <Avatar name="Aylin Duran" tone="amber" decorative />
        <div className={css.body}>
          <p className={css.by}>Aylin Duran <span>10:24</span></p>
          <p className={css.text}>The new label printer is set up at packing station two. Old rolls still fit.</p>
          <Reactions options={options} defaultValue={first} label="Reactions to Aylin's update" />
        </div>
      </article>
      <article className={css.post}>
        <Avatar name="Tomas Vero" tone="green" decorative />
        <div className={css.body}>
          <p className={css.by}>Tomas Vero <span>10:31</span></p>
          <p className={css.text}>I moved the spare rolls to the shelf next to it.</p>
          <Reactions options={options} defaultValue={second} label="Reactions to Tomas's update" />
        </div>
      </article>
    </div>
  );
}
```
