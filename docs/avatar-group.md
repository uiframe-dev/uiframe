# Avatar group

Shows who is involved in a small overlapping stack, with the rest behind a count that opens the full list.

- Name: `avatar-group`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add avatar-group
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/avatar-group.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { AvatarGroup } from "@/components/uiframe/AvatarGroup";
```

## Props

```ts
type AvatarGroupProps = {
  /** Everyone, in display order. The group does the truncating, so the count stays right. */
  members: readonly AvatarGroupMember[];
  /** Avatars shown before the rest fold into the count. */
  max?: number;
  size?: Exclude<AvatarSize, "xl">;
  /** Accessible name, and the title of the full list. */
  label?: string;
  className?: string;
};

type AvatarGroupMember = {
  name: string;
  /** Needed only when two members share a name. */
  id?: string;
  src?: string;
  tone?: AvatarTone;
  status?: AvatarStatus;
};

type AvatarTone = "neutral" | "blue" | "green" | "amber" | "red";

type AvatarStatus = Exclude<StatusDotStatus, "degraded">;

type StatusDotStatus = "online" | "busy" | "away" | "degraded" | "offline";

type AvatarSize = "sm" | "md" | "lg" | "xl";
```

## Example

Runs as it is after `add avatar-group --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { AvatarGroup, type AvatarGroupMember } from "@/components/uiframe/AvatarGroup";
import { Button } from "@/components/uiframe/Button";
import css from "./AvatarGroup.module.css";

const everyone: AvatarGroupMember[] = [
  { name: "Nora Lind", tone: "blue", status: "online" },
  { name: "Tomas Vero", tone: "green", status: "online" },
  { name: "Aylin Duran", tone: "amber", status: "away" },
  { name: "Peter Okafor", tone: "red" },
  { name: "Ida Holm" },
  { name: "Marek Sil", tone: "blue", status: "offline" },
  { name: "Lena Brandt", tone: "green" },
  { name: "Joel Amari", tone: "amber" }
];

export default function AvatarGroupDemo() {
  const [count, setCount] = useState(7);
  return (
    <div className={css.card}>
      <div className={css.row}>
        <div className={css.text}><p>Spring price list</p><small>{count} {count === 1 ? "editor" : "editors"}</small></div>
        <AvatarGroup members={everyone.slice(0, count)} label="Editors" />
      </div>
      <div className={css.row}>
        <div className={css.text}><p>Returns policy</p><small>3 reviewers</small></div>
        <AvatarGroup members={everyone.slice(2, 5)} size="sm" label="Reviewers" />
      </div>
      <div className={css.row}>
        <div className={css.text}><p>Night shift</p><small>8 people</small></div>
        <AvatarGroup members={everyone} max={3} size="lg" label="Night shift" />
      </div>
      <div className={css.actions}>
        <Button variant="secondary" size="sm" aria-disabled={count === 1 || undefined} onClick={() => setCount(Math.max(1, count - 1))}>Remove editor</Button>
        <Button variant="secondary" size="sm" aria-disabled={count === everyone.length || undefined} onClick={() => setCount(Math.min(everyone.length, count + 1))}>Add editor</Button>
      </div>
    </div>
  );
}
```
