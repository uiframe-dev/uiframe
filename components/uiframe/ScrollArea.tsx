/* UIFrame. MIT licence. */
"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type Ref } from "react";
import { cx, mergeRefs } from "./core";
import css from "./ScrollArea.module.css";

export type ScrollAreaEdges = { top: boolean; bottom: boolean; left: boolean; right: boolean };

export type ScrollAreaProps = {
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

type Axis = "x" | "y";
const SHORTEST = 28;

/** Native scrolling with quiet overlay bars and edges that fade only as far as there is more to see. */
export function ScrollArea({
  children, label, orientation = "vertical", maxHeight, fade = 28, bars = "auto", snap, onEdgesChange, viewportRef, className
}: ScrollAreaProps) {
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const thumbs = { x: useRef<HTMLSpanElement>(null), y: useRef<HTMLSpanElement>(null) };
  const [over, setOver] = useState({ x: false, y: false });
  const edges = useRef<ScrollAreaEdges>({ top: false, bottom: false, left: false, right: false });
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ axis: Axis; at: number; scroll: number } | null>(null);
  const report = useRef(onEdgesChange);
  report.current = onEdgesChange;
  const [refs] = useState(() => (node: HTMLDivElement | null) => mergeRefs(view, viewportRef)(node));

  // Written straight to the elements, so scrolling never re-renders the content.
  const sync = useCallback(() => {
    const node = view.current;
    if (!node) return;
    const read = {
      y: { at: node.scrollTop, size: node.clientHeight, full: node.scrollHeight, on: orientation !== "horizontal" },
      x: { at: node.scrollLeft, size: node.clientWidth, full: node.scrollWidth, on: orientation !== "vertical" }
    };
    for (const axis of ["x", "y"] as const) {
      const { at, size, full, on } = read[axis], thumb = thumbs[axis].current, rail = thumb?.parentElement;
      const spare = on ? Math.max(0, full - size) : 0;
      node.style.setProperty(axis === "y" ? "--top" : "--left", Math.min(fade, Math.max(0, at)) + "px");
      node.style.setProperty(axis === "y" ? "--bottom" : "--right", Math.min(fade, Math.max(0, spare - at)) + "px");
      if (!thumb || !rail || spare <= 0) continue;
      const track = axis === "y" ? rail.clientHeight : rail.clientWidth;
      const length = Math.max(SHORTEST, track * size / full);
      thumb.style[axis === "y" ? "height" : "width"] = length + "px";
      thumb.style.translate = axis === "y" ? `0 ${(track - length) * at / spare}px` : `${(track - length) * at / spare}px 0`;
    }
    const more = {
      top: read.y.on && read.y.at > 1, bottom: read.y.on && read.y.full - read.y.size - read.y.at > 1,
      left: read.x.on && read.x.at > 1, right: read.x.on && read.x.full - read.x.size - read.x.at > 1
    };
    const now = { x: read.x.on && read.x.full > read.x.size + 1, y: read.y.on && read.y.full > read.y.size + 1 };
    setOver(old => old.x === now.x && old.y === now.y ? old : now);
    if ((Object.keys(more) as (keyof ScrollAreaEdges)[]).some(edge => more[edge] !== edges.current[edge])) {
      edges.current = more;
      report.current?.(more);
    }
  }, [orientation, fade]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const node = view.current, inner = content.current;
    if (!node || !inner) return;
    sync();
    const watch = new ResizeObserver(sync);
    watch.observe(node);
    watch.observe(inner);
    // A plain wheel moves a horizontal strip, and hands over to the page once the strip has reached its end.
    function wheel(event: WheelEvent) {
      if (!node || orientation !== "horizontal" || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const spare = node.scrollWidth - node.clientWidth;
      if (event.deltaY < 0 ? node.scrollLeft <= 0 : node.scrollLeft >= spare - 1) return;
      event.preventDefault();
      node.scrollLeft += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => { watch.disconnect(); node.removeEventListener("wheel", wheel); };
  }, [sync, orientation]);
  useEffect(sync, [sync, over]);
  useEffect(() => () => clearTimeout(idle.current), []);

  function scrolled() {
    sync();
    if (root.current) root.current.dataset.scrolling = "";
    clearTimeout(idle.current);
    idle.current = setTimeout(() => { delete root.current?.dataset.scrolling; }, 900);
  }

  function grab(event: PointerEvent<HTMLDivElement>, axis: Axis) {
    const node = view.current, thumb = thumbs[axis].current;
    if (!node || !thumb || event.button !== 0) return;
    event.preventDefault();
    const at = axis === "y" ? event.clientY : event.clientX;
    if (event.target !== thumb) {
      const box = thumb.getBoundingClientRect(), way = at < (axis === "y" ? box.top : box.left) ? -.9 : .9;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      node.scrollBy({ [axis === "y" ? "top" : "left"]: way * (axis === "y" ? node.clientHeight : node.clientWidth), behavior: calm ? "instant" : "smooth" });
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { axis, at, scroll: axis === "y" ? node.scrollTop : node.scrollLeft };
    node.style.scrollSnapType = "none";
    event.currentTarget.dataset.held = "";
  }
  function pull(event: PointerEvent<HTMLDivElement>) {
    const node = view.current, held = drag.current, thumb = held && thumbs[held.axis].current;
    if (!node || !held || !thumb) return;
    const rail = event.currentTarget;
    if (held.axis === "y") node.scrollTop = held.scroll + (event.clientY - held.at) * (node.scrollHeight - node.clientHeight) / Math.max(1, rail.clientHeight - thumb.offsetHeight);
    else node.scrollLeft = held.scroll + (event.clientX - held.at) * (node.scrollWidth - node.clientWidth) / Math.max(1, rail.clientWidth - thumb.offsetWidth);
  }
  function drop(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    drag.current = null;
    delete event.currentTarget.dataset.held;
    if (view.current) view.current.style.scrollSnapType = snap ?? "";
  }

  const rail = (axis: Axis) => over[axis] && (
    <div
      className={cx(css.rail, css[axis])} aria-hidden="true"
      onPointerDown={event => grab(event, axis)} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop}
    ><span ref={thumbs[axis]} className={css.thumb} /></div>
  );

  return (
    <div ref={root} className={cx(css.root, className)} data-bars={bars} data-both={(over.x && over.y) || undefined}>
      <div
        ref={refs} className={cx(css.view, css[orientation])} style={{ maxHeight, scrollSnapType: snap }}
        role={label ? "region" : undefined} aria-label={label} tabIndex={over.x || over.y ? 0 : undefined} onScroll={scrolled}
      ><div ref={content} className={css.content}>{children}</div></div>
      {rail("y")}
      {rail("x")}
    </div>
  );
}

export default ScrollArea;
