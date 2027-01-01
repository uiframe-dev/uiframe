# Scroll area

Native scrolling with quiet overlay bars and edges that fade while there is more to see.

- Name: `scroll-area`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: none beyond React 19
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add scroll-area
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/scroll-area.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ScrollArea } from "@/components/uiframe/ScrollArea";
```

## Props

```ts
type ScrollAreaProps = {
  children: ReactNode;
  /** Names the area and makes it a landmark region. */
  label?: string;
  orientation?: "vertical" | "horizontal" | "both";
  /** Height limit for an area that otherwise grows with its content. */
  maxHeight?: CSSProperties["maxHeight"];
  /** Length of the edge fade in px. 0 turns it off. */
  fade?: number;
  /** "auto" shows the bars while scrolling or hovering. */
  bars?: "auto" | "always";
  /** CSS `scroll-snap-type`, for example "x mandatory". */
  snap?: CSSProperties["scrollSnapType"];
  /** Fires when content starts or stops continuing past an edge. */
  onEdgesChange?: (edges: ScrollAreaEdges) => void;
  /** The element that scrolls. */
  viewportRef?: Ref<HTMLDivElement>;
  className?: string;
};

type ScrollAreaEdges = { top: boolean; bottom: boolean; left: boolean; right: boolean };
```

## Example

Runs as it is after `add scroll-area --example`, which also brings its stylesheet and sample data.

```tsx
import { ScrollArea } from "@/components/uiframe/ScrollArea";
import css from "./ScrollArea.module.css";

const people = ["Mara Lindqvist", "Tomas Reed", "Ines Varga"];
const verbs = ["updated the delivery address", "added a note", "changed the status to Packing", "attached a signed form", "merged a duplicate contact"];
const events = Array.from({ length: 16 }, (_, index) => ({ who: people[index % 3], what: verbs[index % 5], when: `${17 - Math.floor(index / 2)}:${index % 2 ? "05" : "40"}` }));
const views = [["All customers", 428], ["Renewing soon", 36], ["No contact in 90\u00a0days", 17], ["New this month", 22], ["Missing email", 9], ["Archived", 140]] as const;

export default function ScrollAreaDemo() {
  return (
    <div className={css.stage}>
      <div className={css.card}>
        <h3>Activity</h3>
        <ScrollArea className={css.area} maxHeight={240} label="Activity">
          <ul className={css.list}>{events.map((event, index) => <li key={index}><span><b>{event.who}</b> {event.what}</span><time>{event.when}</time></li>)}</ul>
        </ScrollArea>
      </div>
      <ScrollArea orientation="horizontal" snap="x proximity" label="Saved views">
        <ul className={css.strip}>{views.map(([name, count]) => <li key={name}><span>{name}</span><span className={css.count}>{count}</span></li>)}</ul>
      </ScrollArea>
    </div>
  );
}
```
