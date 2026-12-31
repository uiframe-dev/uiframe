/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { DragDropVerticalIcon } from "@hugeicons/core-free-icons";
import { cx, glyph, useControllable, VisuallyHidden } from "./core";
import css from "./ReorderableList.module.css";

export type ReorderableListItem = {
  id: string;
  title: string;
  description?: string;
  /** Between the handle and the text, such as an icon or avatar. */
  leading?: ReactNode;
  /** At the end of the row, such as a badge or button. */
  trailing?: ReactNode;
};

export type ReorderableListProps<T extends ReorderableListItem = ReorderableListItem> = {
  /** Items in their current order. */
  value?: T[];
  defaultValue?: T[];
  /** Called once with the new order when an item is dropped somewhere else. */
  onChange?: (items: T[]) => void;
  /** Accessible name of the list. */
  label: string;
  /** Shows each item's position. */
  numbered?: boolean;
  disabled?: boolean;
  className?: string;
};

type Lift = {
  id: string;
  from: number;
  to: number;
  by: "pointer" | "keyboard";
  /** Pointer travel in page pixels. */
  offset: number;
  /** True while the row glides into its place, just before the order is saved. */
  landing: boolean;
  tops: number[];
  heights: number[];
};

/** How far a row has to move from slot `from` to sit in slot `to`. */
function travel({ from, to, tops, heights }: Lift) {
  return to >= from ? tops[to] + heights[to] - (tops[from] + heights[from]) : tops[to] - tops[from];
}

export function ReorderableList<T extends ReorderableListItem = ReorderableListItem>({
  value, defaultValue = [], onChange, label, numbered = false, disabled = false, className
}: ReorderableListProps<T>) {
  const uid = useId();
  const list = useRef<HTMLOListElement>(null);
  const [items, setItems] = useControllable<T[]>(value, defaultValue, onChange);
  const [lift, setLiftState] = useState<Lift | null>(null);
  const [message, setMessage] = useState("");
  const live = useRef<Lift | null>(null);
  /** Where the drag began on the page, and where the pointer is and has been in the window. */
  const start = useRef({ y: 0, client: 0, min: 0, max: 0 });
  const refocus = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Pointer events can arrive faster than renders, so the newest state also lives in a ref.
  const setLift = (next: Lift | null) => { live.current = next; setLiftState(next); };
  const titleOf = (id: string) => items.find(item => item.id === id)?.title ?? "Item";

  function begin(index: number, by: Lift["by"]) {
    const rows = Array.from(list.current!.children) as HTMLElement[];
    setLift({
      id: items[index].id, from: index, to: index, by, offset: 0, landing: false,
      tops: rows.map(row => row.offsetTop), heights: rows.map(row => row.offsetHeight)
    });
  }

  /** Ends the move. The row glides to its slot first; the order changes only once it is there. */
  function end(keep: boolean) {
    const now = live.current;
    if (!now || now.landing) return;
    const last = { ...now, to: keep ? now.to : now.from, landing: true };
    setLift(last);
    setMessage(keep
      ? `${titleOf(now.id)} dropped at position ${last.to + 1} of ${items.length}.`
      : `Move cancelled. ${titleOf(now.id)} is back at position ${now.from + 1}.`);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = setTimeout(() => {
      setLift(null);
      if (last.to === last.from) return;
      const next = [...items];
      next.splice(last.to, 0, ...next.splice(last.from, 1));
      if (list.current?.contains(document.activeElement)) refocus.current = now.id;
      setItems(next);
    }, calm ? 0 : 190);
  }

  // Moving a DOM node drops its focus, so the handle gets it back after the order changes.
  useLayoutEffect(() => {
    if (!refocus.current) return;
    list.current?.querySelector<HTMLElement>(`[data-handle="${CSS.escape(refocus.current)}"]`)?.focus({ preventScroll: true });
    refocus.current = null;
  }, [items]);

  function track(clientY: number) {
    const now = live.current;
    if (!now || now.landing) return;
    const spot = start.current;
    spot.client = clientY; spot.min = Math.min(spot.min, clientY); spot.max = Math.max(spot.max, clientY);
    const { from, tops, heights } = now, last = tops.length - 1;
    const offset = Math.max(tops[0] - tops[from],
      Math.min(clientY + window.scrollY - start.current.y, tops[last] + heights[last] - tops[from] - heights[from]));
    const top = tops[from] + offset, bottom = top + heights[from];
    let to = from;
    // A neighbour gives way once the moving edge passes its middle.
    while (to < last && bottom > tops[to + 1] + heights[to + 1] / 2) to++;
    if (to === from) while (to > 0 && top < tops[to - 1] + heights[to - 1] / 2) to--;
    if (to !== now.to) setMessage(`Position ${to + 1} of ${items.length}.`);
    setLift({ ...now, offset, to });
  }

  // While a pointer drag is on, Escape cancels it and the page scrolls near an edge once the pointer has moved towards that edge.
  const dragging = lift?.by === "pointer" && !lift.landing;
  const actions = useRef({ end, track });
  actions.current = { end, track };
  useEffect(() => {
    if (!dragging) return;
    let frame = 0;
    function key(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      actions.current.end(false);
    }
    function tick() {
      const { client: y, min, max } = start.current, edge = 56, far = window.innerHeight - edge;
      const push = y < edge && max - y > 4 ? y - edge : y > far && y - min > 4 ? y - far : 0;
      if (push) {
        const before = window.scrollY;
        window.scrollBy({ top: push / 6, behavior: "instant" });
        if (window.scrollY !== before) actions.current.track(y);
      }
      frame = requestAnimationFrame(tick);
    }
    window.addEventListener("keydown", key, true);
    frame = requestAnimationFrame(tick);
    return () => { window.removeEventListener("keydown", key, true); cancelAnimationFrame(frame); };
  }, [dragging]);

  function press(event: ReactPointerEvent<HTMLButtonElement>, index: number) {
    if (disabled || event.button !== 0 || live.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { y: event.clientY + window.scrollY, client: event.clientY, min: event.clientY, max: event.clientY };
    begin(index, "pointer");
  }

  function key(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const now = live.current;
    if (disabled || now?.landing || now?.by === "pointer") return;
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      if (now) { end(true); return; }
      begin(index, "keyboard");
      setMessage(`${items[index].title} lifted. Position ${index + 1} of ${items.length}. Use the arrow keys to move it, Space to drop it, Escape to cancel.`);
      return;
    }
    if (!now) return;
    if (event.key === "Escape") { event.preventDefault(); end(false); return; }
    const to = event.key === "ArrowUp" ? now.to - 1 : event.key === "ArrowDown" ? now.to + 1
      : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : null;
    if (to === null) return;
    event.preventDefault();
    if (to < 0 || to >= items.length || to === now.to) return;
    setLift({ ...now, to });
    setMessage(`${titleOf(now.id)} moved to position ${to + 1} of ${items.length}.`);
  }

  function shift(index: number) {
    if (!lift) return undefined;
    const { from, to, tops, heights } = lift;
    if (index === from) return dragging ? lift.offset : travel(lift);
    // The room a row leaves behind is its height plus one gap.
    const room = from < tops.length - 1 ? tops[from + 1] - tops[from]
      : tops[from] + heights[from] - (tops[from - 1] + heights[from - 1]);
    return index > from && index <= to ? -room : index < from && index >= to ? room : 0;
  }
  function slot(index: number) {
    if (!lift) return index;
    const { from, to } = lift;
    return index === from ? to : index > from && index <= to ? index - 1 : index < from && index >= to ? index + 1 : index;
  }

  return (
    <div className={cx(css.root, className)}>
      <ol ref={list} aria-label={label} className={css.list} data-moving={lift ? true : undefined}>
        {items.map((item, index) => {
          const lifted = lift?.id === item.id;
          const y = shift(index);
          return (
            <li
              key={item.id}
              className={css.row}
              data-top={lifted || undefined}
              data-lifted={(lifted && !lift.landing) || undefined}
              data-follow={(lifted && dragging) || undefined}
              style={y === undefined ? undefined : { translate: `0 ${y}px` }}
            >
              <button
                type="button"
                className={css.handle}
                data-handle={item.id}
                disabled={disabled}
                aria-label={`Reorder ${item.title}, position ${index + 1} of ${items.length}`}
                aria-describedby={`${uid}-help`}
                aria-pressed={lifted && !lift.landing}
                onPointerDown={event => press(event, index)}
                onPointerMove={event => { if (dragging) track(event.clientY); }}
                onPointerUp={() => { if (live.current?.by === "pointer") end(true); }}
                onPointerCancel={() => { if (live.current?.by === "pointer") end(false); }}
                onKeyDown={event => key(event, index)}
                onBlur={() => { if (live.current?.by === "keyboard") end(false); }}
              >
                <HugeiconsIcon icon={DragDropVerticalIcon} {...glyph} />
              </button>
              {numbered && <span className={css.number} aria-hidden="true">{slot(index) + 1}</span>}
              {item.leading != null && <span className={css.leading}>{item.leading}</span>}
              <span className={css.body}>
                <span className={css.copy}>
                  <span className={css.title}>{item.title}</span>
                  {item.description && <span className={css.description}>{item.description}</span>}
                </span>
                {item.trailing != null && <span className={css.trailing}>{item.trailing}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <span id={`${uid}-help`} hidden>Press Space to lift, the arrow keys to move, Space to drop, Escape to cancel.</span>
      <VisuallyHidden role="status" aria-live="assertive">{message}</VisuallyHidden>
    </div>
  );
}

export default ReorderableList;
