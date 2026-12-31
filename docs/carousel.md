# Carousel

Browse a short row of equal items by swiping, dragging, arrow keys or buttons.

- Name: `carousel`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add carousel
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/carousel.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Carousel } from "@/components/uiframe/Carousel";
```

## Props

```ts
type CarouselProps = {
  /** Accessible name of the carousel. */
  label: string;
  /** One child per slide. */
  children: ReactNode;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Width of one slide as a CSS length. `cqi` units measure the carousel itself. */
  slideSize?: string;
  /** Names a slide for assistive technology. The default is "2 of 5". */
  slideLabel?: (index: number, count: number) => string;
  /** Milliseconds per slide. Adds a play and pause button; people start the rotation themselves. */
  interval?: number;
  className?: string;
};
```

## Example

Runs as it is after `add carousel --example`, which also brings its stylesheet and sample data.

```tsx
import { Badge } from "@/components/uiframe/Badge";
import { Carousel } from "@/components/uiframe/Carousel";
import css from "./Carousel.module.css";

const rooms = [
  { name: "Harbour room", seats: 8, note: "Screen, whiteboard, view of the quay", free: true, photo: "harbour-room" },
  { name: "Garden studio", seats: 14, note: "Movable tables, opens to the terrace", free: true, photo: "garden-studio" },
  { name: "Quiet corner", seats: 2, note: "One desk and a door that closes", free: false, photo: "quiet-corner" },
  { name: "Long table", seats: 20, note: "Best for lunches and reviews", free: true, photo: "long-table" },
  { name: "Print workshop", seats: 6, note: "Cutter, press and drying racks", free: false, photo: "print-workshop" }
];

export default function CarouselDemo() {
  return (
    <Carousel label="Rooms to book" interval={4000}>
      {rooms.map(room => (
        <article key={room.name} className={css.card}>
          <img src={`https://uiframe.dev/photos/scenes/${room.photo}.webp`} alt="" draggable={false} />
          <div className={css.copy}>
            <h3>{room.name}</h3>
            <Badge tone={room.free ? "green" : "neutral"} dot>{room.free ? "Free now" : "In use"}</Badge>
            <p>{room.note}</p>
            <span>{room.seats} seats</span>
          </div>
        </article>
      ))}
    </Carousel>
  );
}
```
