# Skeleton

Holds the shape of content while it loads, so nothing jumps when it arrives.

- Name: `skeleton`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add skeleton
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/skeleton.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Skeleton } from "@/components/uiframe/Skeleton";
```

## Props

```ts
type SkeletonProps = {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  circle?: boolean;
  /** Place in the pulse wave: each step starts a beat later, so a group of blocks reads as one movement. */
  order?: number;
  /** Draws a ready-made text placeholder with this many lines instead of one block. */
  lines?: number;
  /** Adds a round avatar before the lines. Three lines unless `lines` says otherwise. */
  avatar?: boolean;
  /** Read to screen readers while loading. The ready-made placeholder says "Loading content" by default;
   *  a single block stays silent unless you give it a label. */
  label?: string;
  /** The real content. The placeholder crossfades into it, and the height follows, when `loading` turns false. */
  children?: ReactNode;
  /** Only used with children. Default true. */
  loading?: boolean;
  /** Your own arrangement of blocks to show while loading, in place of the ready-made one. */
  placeholder?: ReactNode;
  className?: string;
  style?: CSSProperties;
};
```

## Example

Runs as it is after `add skeleton --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { Badge } from "@/components/uiframe/Badge";
import { Button } from "@/components/uiframe/Button";
import { Skeleton } from "@/components/uiframe/Skeleton";
import css from "./Skeleton.module.css";

export default function SkeletonDemo() {
  const [round, setRound] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 2200);
    return () => clearTimeout(timer);
  }, [round]);

  return (
    <div className={css.demo}>
      <div className={css.pair}>
        <article className={css.card}>
          <Skeleton avatar lines={5} loading={!ready} label="Loading profile">
            <header>
              <span className={css.face} aria-hidden="true">RO</span>
              <div><b>Rana Okafor</b><small>Account owner</small></div>
              <Badge tone="green" dot>Active</Badge>
            </header>
            <p className={css.text}>Prefers a call before the monthly invoice goes out. The delivery address changed in February, so check it with each order.</p>
          </Skeleton>
        </article>
        <div className={css.card}>
          <Skeleton loading={!ready} label="Loading order" placeholder={
            <div className={css.bones}>
              <Skeleton width="34%" />
              <Skeleton width="52%" height={20} order={1} />
              <Skeleton width="68%" height={10} order={2} />
            </div>
          }>
            <div className={css.order}>
              <span>Order 2041</span>
              <b>18 boxes</b>
              <small>Leaves on Thursday</small>
            </div>
          </Skeleton>
        </div>
      </div>
      <Button variant="secondary" size="sm" disabled={!ready} onClick={() => { setReady(false); setRound(round + 1); }}>Load again</Button>
    </div>
  );
}
```
