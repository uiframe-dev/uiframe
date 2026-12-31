# Avatar

Identifies a person or account by photo, falling back to initials and then a neutral mark, with optional presence.

- Name: `avatar`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add avatar
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/avatar.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Avatar } from "@/components/uiframe/Avatar";
```

## Props

```ts
type AvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Full name: the accessible name, and the source of the initials. Leave it empty for someone unknown. */
  name?: string;
  src?: string;
  size?: AvatarSize;
  /** Circle for people, square for accounts and teams. */
  shape?: "circle" | "square";
  /** Soft fill behind the initials. */
  tone?: AvatarTone;
  status?: AvatarStatus;
  /** Hides the avatar from assistive tech. Use it when the name is written right next to it. */
  decorative?: boolean;
};

type AvatarSize = "sm" | "md" | "lg" | "xl";

type AvatarTone = "neutral" | "blue" | "green" | "amber" | "red";

type AvatarStatus = Exclude<StatusDotStatus, "degraded">;

type StatusDotStatus = "online" | "busy" | "away" | "degraded" | "offline";
```

## Example

Runs as it is after `add avatar --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Avatar, type AvatarStatus } from "@/components/uiframe/Avatar";
import { Segmented } from "@/components/uiframe/Field";
import css from "./Avatar.module.css";

// The faces are generated: none of these people exist.
const photo = (number: string) => `https://uiframe.dev/photos/people/${number}-160.webp`;

export default function AvatarDemo() {
  const [status, setStatus] = useState("online");
  return (
    <div className={css.card}>
      <section className={css.row} aria-label="Sizes">
        <Avatar name="Nora Lind" size="sm" tone="blue" />
        <Avatar name="Nora Lind" tone="blue" />
        <Avatar name="Nora Lind" size="lg" tone="blue" />
        <Avatar name="Nora Lind" size="xl" src={photo("09")} status={status === "none" ? undefined : status as AvatarStatus} />
      </section>
      <Segmented label="Presence" value={status} onChange={setStatus}
        options={[{ value: "online", label: "Online" }, { value: "away", label: "Away" }, { value: "busy", label: "Busy" }, { value: "none", label: "None" }]} />
      <ul className={css.people} role="list">
        <li><Avatar decorative name="Tomas Vero" src={photo("06")} status="online" /><span>Tomas Vero<small>Online</small></span></li>
        <li><Avatar decorative name="Aylin Duran" tone="amber" status="away" /><span>Aylin Duran<small>Away</small></span></li>
        <li><Avatar decorative name="Peter Okafor" tone="red" status="busy" /><span>Peter Okafor<small>Busy</small></span></li>
        <li><Avatar decorative name="Ida Holm" status="offline" /><span>Ida Holm<small>Offline</small></span></li>
        <li><Avatar decorative name="Warehouse North" shape="square" /><span>Warehouse North<small>Team account</small></span></li>
        <li><Avatar decorative /><span>Unassigned<small>No name yet</small></span></li>
      </ul>
    </div>
  );
}
```
