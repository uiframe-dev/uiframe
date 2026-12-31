# Empty states

One drawing that changes pose for no results, offline, caught up and not found, each with its next action.

- Name: `empty-states`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add empty-states
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/empty-states.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { EmptyStates } from "@/components/uiframe/EmptyStates";
```

## Props

```ts
type EmptyStatesProps = {
  /** One scene shows without tabs, which is how a real screen uses it. */
  scenes?: readonly EmptyStatesScene[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  /** Runs the scene's action. Return a promise to show the pending state, reject it to show `failed`. */
  onAction?: (id: string, resolved: boolean) => void | Promise<void>;
  /** Drops the edge and background when the block sits inside another surface. */
  flush?: boolean;
  /** Accessible name of the tab list. */
  label?: string;
  className?: string;
};

type EmptyStatesScene = EmptyStatesCopy & {
  /** Unique within the block. */
  id: string;
  /** Tab text. */
  label: string;
  art: EmptyStatesArt;
  /** Description while the action runs. */
  pending?: string;
  /** Copy after the action succeeded. Without it the scene stays as it was. */
  resolved?: EmptyStatesCopy;
  /** Description after the action failed. */
  failed?: string;
};

type EmptyStatesCopy = { title: string; description: string; action?: string };

type EmptyStatesArt = "no-results" | "offline" | "caught-up" | "not-found";
```

## Example

Runs as it is after `add empty-states --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { EmptyStates, emptyStatesScenes, type EmptyStatesScene } from "@/components/uiframe/EmptyStates";

const resolved: Record<string, EmptyStatesScene["resolved"]> = {
  "no-results": { title: "18 matching records", description: "Filters cleared. Results from every status are shown.", action: "Restore filters" },
  offline: { title: "Back online", description: "Two saved edits have been synced.", action: "Go offline" },
  "caught-up": { title: "Still all caught up", description: "Checked just now. Nothing new.", action: "Check again" },
  "not-found": { title: "Found in the archive", description: "“Spring intake list” was archived last month.", action: "Show the broken link" }
};
const scenes = emptyStatesScenes.map(scene => ({ ...scene, resolved: resolved[scene.id] }));

export default function EmptyStatesDemo() {
  const [scene, setScene] = useState("no-results");
  return (
    <EmptyStates scenes={scenes} value={scene} onChange={setScene}
      onAction={(id, done) => id === "no-results" || (done && id !== "caught-up")
        ? undefined
        : new Promise(resolve => setTimeout(resolve, 900))} />
  );
}
```
