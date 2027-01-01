/* UIFrame. MIT licence. */
"use client";

import { useRef, useState, type CSSProperties } from "react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { VisuallyHidden, cx, glyph, useMediaQuery, useIsoLayoutEffect } from "./core";
import css from "./Pagination.module.css";

export type PaginationProps = {
  /** Current page, 1-based. Clamped to the range. */
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  /** Pages shown on each side of the current one when there is room. */
  siblings?: number;
  /** Accessible name of the landmark. */
  label?: string;
  disabled?: boolean;
  className?: string;
};

type Slot = number | "before" | "after";

const digits = new Intl.NumberFormat("en");

/** Always returns the same number of slots for a given room, so the row keeps its width from page to page. */
function slotsFor(page: number, count: number, room: number): Slot[] {
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => from + index);
  if (count <= room) return range(1, count);
  const run = room - 2;
  if (page <= run - 1) return [...range(1, run), "after", count];
  if (page >= count - run + 2) return [1, "before", ...range(count - run + 1, count)];
  const side = (room - 5) / 2;
  return [1, "before", ...range(page - side, page + side), "after", count];
}

export function Pagination({
  page, pageCount, onPageChange, siblings = 1, label = "Pagination", disabled = false, className
}: PaginationProps) {
  const nav = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const placed = useRef<{ node: HTMLElement | null; lefts: Map<string, number> }>({ node: null, lefts: new Map() });
  const coarse = useMediaQuery("(pointer: coarse)");
  const count = Math.max(0, Math.floor(pageCount));
  const current = Math.min(Math.max(1, Math.floor(page)), Math.max(1, count));
  const widest = 5 + Math.max(0, Math.floor(siblings)) * 2;
  const [found, setRoom] = useState<number | null>(null);
  const room = found ?? widest;
  const length = digits.format(count).length;

  // Fewer numbers in a narrow container instead of a second row; under five slots it reads "Page 4 of 20".
  useIsoLayoutEffect(() => {
    const node = nav.current;
    if (!node) return;
    const step = coarse ? 44 : 32, gap = coarse ? 0 : 4;
    const cell = Math.max(step, 12 + length * 8);
    const fit = () => {
      const free = node.clientWidth - 2 * (step + gap);
      const slots = Math.floor((free + gap) / (cell + gap));
      // A short run that fits whole is shown whole; a longer one needs an odd number of slots to centre the current page.
      setRoom(count <= Math.min(widest, slots) ? count : Math.min(widest, slots % 2 ? slots : slots - 1));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(node);
    return () => watch.disconnect();
  }, [coarse, count, length, widest]);

  const compact = room < 5 && count > room;

  // Numbers and the mark glide sideways only: a short last page moves the whole row up, and that must not be animated.
  useIsoLayoutEffect(() => {
    const box = track.current;
    if (!box) return;
    const first = placed.current.node !== box;
    const before = first ? new Map<string, number>() : placed.current.lefts, lefts = new Map<string, number>();
    const calm = first || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const glide = (node: HTMLElement, key: string, left: number) => {
      lefts.set(key, left);
      if (calm) return;
      const old = before.get(key);
      if (old === undefined) { node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }); return; }
      // A glide that is still running hands over its position, so quick presses never jump.
      const from = old + (parseFloat(getComputedStyle(node).translate) || 0) - left;
      if (from) node.animate([{ translate: `${from}px 0` }, { translate: "0px 0" }], { duration: 280, easing: "cubic-bezier(.22, 1, .36, 1)" });
    };
    for (const item of box.querySelectorAll("li")) glide(item, item.dataset.slot!, item.offsetLeft);
    const chosen = box.querySelector<HTMLElement>("[aria-current]")?.parentElement, mark = box.querySelector<HTMLElement>("[data-mark]");
    if (chosen && mark) {
      mark.style.left = chosen.offsetLeft + "px";
      mark.style.width = chosen.offsetWidth + "px";
      glide(mark, "mark", chosen.offsetLeft);
      box.dataset.ready = "";
    }
    placed.current = { node: box, lefts };
  }, [current, count, room, coarse, compact]);

  if (count === 0) return null;

  const go = (target: number) => {
    if (!disabled && target !== current && target >= 1 && target <= count) onPageChange(target);
  };
  // aria-disabled, not disabled: reaching the last page must not drop keyboard focus.
  const arrow = (name: string, target: number, icon: typeof ArrowLeft01Icon) => (
    <button type="button" className={cx(css.cell, css.arrow)} aria-label={name}
      aria-disabled={disabled || target < 1 || target > count || undefined} onClick={() => go(target)}>
      <HugeiconsIcon icon={icon} {...glyph} />
    </button>
  );

  const words = <span className={css.compact}>Page {digits.format(current)} of {digits.format(count)}</span>;
  const numbers = (room: number) => (
    <div ref={found === null ? undefined : track} className={css.track}>
      <span className={css.mark} data-mark="" aria-hidden="true" />
      <ul className={css.list}>
        {slotsFor(current, count, room).map(slot => (
          <li key={slot} data-slot={slot}>
            {typeof slot === "number" ? (
              <button type="button" className={css.cell} aria-label={`Page ${slot}`}
                aria-current={slot === current ? "page" : undefined} aria-disabled={disabled || undefined}
                onClick={() => go(slot)}>{digits.format(slot)}</button>
            ) : (
              <span className={css.gap} aria-hidden="true">…</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
  // Until the width is known every length the row can have is drawn, and the style sheet shows the one that fits.
  const longest = Math.min(count, widest), lengths = [0, ...Array.from({ length: Math.max(0, Math.ceil((longest - 5) / 2)) }, (_, index) => 5 + index * 2), longest];

  return (
    <nav ref={nav} aria-label={label} className={cx(css.nav, className)} data-disabled={disabled || undefined} data-unmeasured={found === null || undefined}>
      {arrow("Previous page", current - 1, ArrowLeft01Icon)}
      {found === null ? (
        <div className={css.lengths} style={{ "--digits": length } as CSSProperties}>
          {lengths.map((slots, index) => (
            <div key={slots} className={css.length} inert={slots !== longest} style={{ "--slots": slots, "--more": lengths[index + 1] ?? 999 } as CSSProperties}>{slots ? numbers(slots) : words}</div>
          ))}
        </div>
      ) : compact ? words : numbers(room)}
      {arrow("Next page", current + 1, ArrowRight01Icon)}
      <VisuallyHidden role="status">{`Page ${current} of ${count}`}</VisuallyHidden>
    </nav>
  );
}

export default Pagination;
