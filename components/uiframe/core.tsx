/* UIFrame. MIT licence. */
"use client";

// The shared core of the kit. Every component builds on these instead of re-solving the same problem,
// so class names, controlled values, layers, focus and positioning behave the same everywhere.
import {
  Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type CSSProperties, type KeyboardEvent, type ReactNode, type Ref, type RefObject
} from "react";
import { createPortal } from "react-dom";

/** Joins class names, skipping anything falsy: cx(css.root, active && css.active, className). */
export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** Lets a long address or file name break after a slash, an @ or a dash and before a dot, so that it never breaks inside a word. */
export function breakable(text: string): ReactNode {
  return text.split(/(?<=[/@_-])|(?=\.)/).map((part, at) => <Fragment key={at}>{at > 0 && <wbr />}{part}</Fragment>);
}

/** Standard icon drawing for the kit: 16px, 1.6 stroke, hidden from assistive tech. Spread onto HugeiconsIcon. */
export const glyph = { size: 16, strokeWidth: 1.6, "aria-hidden": true } as const;

/** Spring presets for motion. Position changes use `move`, small marks `snap`, large surfaces `settle`. None overshoot. */
export const springs = {
  snap: { type: "spring", stiffness: 540, damping: 34 },
  move: { type: "spring", stiffness: 430, damping: 38 },
  settle: { type: "spring", stiffness: 320, damping: 36 }
} as const;

/** useLayoutEffect in the browser, useEffect on the server, where layout effects only warn. */
export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One state that works controlled (value given) or uncontrolled (defaultValue), the way native inputs do. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (next: T) => void) {
  const [inner, setInner] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : inner;
  const latest = useRef(onChange);
  latest.current = onChange;
  const set = useCallback((next: T) => {
    if (!controlled) setInner(next);
    latest.current?.(next);
  }, [controlled]);
  return [current, set] as const;
}

/** Assigns one node to several refs. */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) (ref as { current: T | null }).current = node;
    }
  };
}

/**
 * True when the media query matches. False on the server and while hydrating, so the first markup always agrees;
 * anything mounted later (a menu, a dialog) reads the real value on its first render.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", notify);
    return () => list.removeEventListener("change", notify);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** True when the reader asked for less motion. Use this, not the one in motion/react, which breaks hydration. */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

const stays = () => () => {};
/** True in the page's first HTML and while React takes it over, false for anything added later. What a visitor already sees must not play its entrance. */
export function useFirstHtml(): boolean {
  return useSyncExternalStore(stays, () => false, () => true);
}

/** Renders children at the end of <body>, so a floating layer is never clipped by its parent. Client only. */
export function Portal({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? createPortal(children, document.body) : null;
}

const focusable =
  "a[href],button:not(:disabled),input:not(:disabled):not([type='hidden']),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex='-1']),[contenteditable='true']";

/** The elements Tab can reach inside a node, in order, skipping hidden ones. */
export function tabStops(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(focusable))
    .filter(node => node.getClientRects().length > 0 && !node.closest("[inert]"));
}

/** Layers close on pointerdown and give focus back at once, but the mousedown that follows drops it onto the page body when it
 *  lands beside every control. This returns it when the press ends. `before` had the focus before the layer closed: if it has not
 *  changed, nothing was given back and the press works as it always does, except on the button of a list that never took the focus.
 *  The press itself is left alone, so it can select text. */
function keepReturnedFocus(before: Element | null, inside: RefObject<HTMLElement | null>[]) {
  const end = new AbortController(), options = { capture: true, signal: end.signal };
  const opener = before?.matches("button[aria-haspopup], button[aria-expanded], [role='combobox']:not(input)") && inside.some(ref => ref.current?.contains(before));
  let held: HTMLElement | null = null;
  document.addEventListener("mousedown", () => {
    const now = document.activeElement;
    if (now instanceof HTMLElement && (now !== before || opener) && now !== document.body) held = now; else end.abort();
  }, options);
  document.addEventListener("mouseup", () => {
    end.abort();
    if (!held?.isConnected || document.activeElement !== document.body) return;
    // Focus in a text field would take the selection that was just made.
    if (held.matches("input, textarea, [contenteditable]") && document.getSelection()?.isCollapsed === false) return;
    held.focus({ preventScroll: true });
  }, options);
  // A touch that turned into a scroll sends no mousedown. The press that closed the layer is still on its way, so only a later one counts.
  document.addEventListener("pointercancel", () => end.abort(), options);
  setTimeout(() => { if (!end.signal.aborted) document.addEventListener("pointerdown", () => end.abort(), options); });
}

// Open layers, innermost last. Escape and outside presses only ever reach the top one.
const layers: object[] = [];

/** Closes a layer on Escape or on a press outside every given element. Nested layers close one at a time.
 *  Focus that the closing layer gives back survives the press, unless the press lands on another control. */
export function useDismiss(
  active: boolean,
  onDismiss: (reason: "escape" | "outside") => void,
  inside: RefObject<HTMLElement | null>[],
  options: { escape?: boolean; outside?: boolean } = {}
) {
  const latest = useRef(onDismiss);
  latest.current = onDismiss;
  const refs = useRef(inside);
  refs.current = inside;
  const { escape = true, outside = true } = options;
  useEffect(() => {
    if (!active) return;
    const token = {};
    layers.push(token);
    const top = () => layers[layers.length - 1] === token;
    function key(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || !escape || !top() || event.defaultPrevented) return;
      event.preventDefault();
      latest.current("escape");
    }
    function press(event: PointerEvent) {
      if (!outside || !top()) return;
      const target = event.target as Node;
      if (refs.current.some(ref => ref.current?.contains(target))) return;
      const before = document.activeElement;
      latest.current("outside");
      keepReturnedFocus(before, refs.current);
    }
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press, true);
    return () => {
      layers.splice(layers.indexOf(token), 1);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", press, true);
    };
  }, [active, escape, outside]);
}

/** Keeps Tab inside a layer while it is open, focuses [data-autofocus] (or the first stop) on open,
 *  and gives focus back to whatever had it when the layer closes. */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean, options: { restore?: boolean } = {}) {
  const { restore = true } = options;
  useEffect(() => {
    const root = ref.current;
    if (!active || !root) return;
    const before = document.activeElement as HTMLElement | null;
    const first = root.querySelector<HTMLElement>("[data-autofocus]") ?? tabStops(root)[0] ?? root;
    // A layer placed by useAnchored is hidden until measured and cannot take focus yet, so try again for a few frames.
    let frame = 0, tries = 0;
    const enter = () => {
      if (root.contains(document.activeElement)) return;
      (root.querySelector<HTMLElement>("[data-autofocus]") ?? tabStops(root)[0] ?? first).focus({ preventScroll: true });
      if (!root.contains(document.activeElement) && tries++ < 6) frame = requestAnimationFrame(enter);
    };
    enter();
    function key(event: globalThis.KeyboardEvent) {
      if (event.key !== "Tab" || !root) return;
      const stops = tabStops(root);
      if (!stops.length) { event.preventDefault(); return; }
      const head = stops[0], tail = stops[stops.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === head || !root.contains(current))) { event.preventDefault(); tail.focus(); }
      else if (!event.shiftKey && (current === tail || !root.contains(current))) { event.preventDefault(); head.focus(); }
    }
    document.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", key);
      if (restore && before?.isConnected) before.focus({ preventScroll: true });
    };
  }, [ref, active, restore]);
}

let locks = 0;
/** Stops the page behind a modal layer from scrolling, without the layout shifting when the scrollbar goes. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    if (locks++ === 0) {
      // Only the width the page really gains is filled: with `scrollbar-gutter: stable` it gains none.
      const before = root.offsetWidth;
      root.style.overflow = "hidden";
      root.style.setProperty("--uf-scrollbar", Math.max(0, root.offsetWidth - before) + "px");
      root.style.paddingRight = "var(--uf-scrollbar)";
    }
    return () => {
      if (--locks === 0) {
        root.style.overflow = "";
        root.style.paddingRight = "";
        root.style.removeProperty("--uf-scrollbar");
      }
    };
  }, [active]);
}

export type Side = "top" | "bottom" | "left" | "right";
export type Align = "start" | "center" | "end";
export type Placement = { side?: Side; align?: Align; gap?: number; margin?: number; matchWidth?: boolean };

/** Places a floating element next to its anchor with `position: fixed`. It flips to the other side when there is
 *  no room, slides to stay inside the viewport, and follows scroll and resize while open.
 *  Returns the style for the floating element, the side it ended up on, and the transform origin for its entrance. */
export function useAnchored(
  anchor: RefObject<HTMLElement | null>,
  floating: RefObject<HTMLElement | null>,
  open: boolean,
  { side = "bottom", align = "start", gap = 6, margin = 8, matchWidth = false }: Placement = {}
) {
  const [place, setPlace] = useState<{ style: CSSProperties; side: Side }>({
    style: { position: "fixed", top: 0, left: 0, visibility: "hidden" }, side
  });
  useIsoLayoutEffect(() => {
    if (!open) return;
    function update() {
      const a = anchor.current?.getBoundingClientRect(), node = floating.current;
      if (!a || !node) return;
      const width = matchWidth ? a.width : node.offsetWidth, height = node.offsetHeight;
      const vw = window.innerWidth, vh = window.innerHeight;
      const room = { top: a.top, bottom: vh - a.bottom, left: a.left, right: vw - a.right };
      const need = side === "top" || side === "bottom" ? height + gap + margin : width + gap + margin;
      const opposite = { top: "bottom", bottom: "top", left: "right", right: "left" } as const;
      const final: Side = room[side] < need && room[opposite[side]] > room[side] ? opposite[side] : side;
      const vertical = final === "top" || final === "bottom";
      const along = (start: number, size: number, own: number) =>
        align === "start" ? start : align === "end" ? start + size - own : start + (size - own) / 2;
      let left = vertical ? along(a.left, a.width, width) : final === "left" ? a.left - gap - width : a.right + gap;
      let top = vertical ? (final === "top" ? a.top - gap - height : a.bottom + gap) : along(a.top, a.height, height);
      left = Math.max(margin, Math.min(left, vw - width - margin));
      top = Math.max(margin, Math.min(top, vh - height - margin));
      const originX = vertical ? Math.max(0, Math.min(width, a.left + a.width / 2 - left)) + "px" : final === "left" ? "100%" : "0%";
      const originY = vertical ? (final === "top" ? "100%" : "0%") : Math.max(0, Math.min(height, a.top + a.height / 2 - top)) + "px";
      setPlace({
        side: final,
        style: {
          position: "fixed", top: Math.round(top), left: Math.round(left), width: matchWidth ? width : undefined,
          maxHeight: vh - margin * 2, transformOrigin: `${originX} ${originY}`
        }
      });
    }
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    if (floating.current) watch?.observe(floating.current);
    if (anchor.current) watch?.observe(anchor.current);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      watch?.disconnect();
    };
  }, [open, side, align, gap, margin, matchWidth]);
  return place;
}

/** Arrow-key movement between the items of a composite widget (menu, tabs, radio group, toolbar).
 *  Spread the returned handler on the container; items are matched by `selector`. Also handles Home, End and type-ahead. */
export function useRoving(
  { selector, orientation = "vertical", loop = true, typeahead = false }:
  { selector: string; orientation?: "vertical" | "horizontal" | "both"; loop?: boolean; typeahead?: boolean }
) {
  const search = useRef({ term: "", time: 0 });
  return useCallback((event: KeyboardEvent<HTMLElement>) => {
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(selector))
      .filter(node => !node.matches(":disabled,[aria-disabled='true']") && node.getClientRects().length > 0);
    if (!items.length) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    const prev = orientation === "horizontal" ? ["ArrowLeft"] : orientation === "vertical" ? ["ArrowUp"] : ["ArrowLeft", "ArrowUp"];
    const next = orientation === "horizontal" ? ["ArrowRight"] : orientation === "vertical" ? ["ArrowDown"] : ["ArrowRight", "ArrowDown"];
    let target: HTMLElement | undefined;
    if (next.includes(event.key)) target = items[index + 1] ?? (loop ? items[0] : undefined);
    else if (prev.includes(event.key)) target = index <= 0 ? (loop ? items[items.length - 1] : undefined) : items[index - 1];
    else if (event.key === "Home") target = items[0];
    else if (event.key === "End") target = items[items.length - 1];
    else if (typeahead && event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = performance.now();
      const term = (now - search.current.time < 600 ? search.current.term : "") + event.key.toLowerCase();
      search.current = { term, time: now };
      const starts = (node: HTMLElement, text: string) => (node.textContent ?? "").trim().toLowerCase().startsWith(text);
      // Pressing one letter again walks through the items that share it; a longer term narrows from the current item.
      const same = term.length > 1 && [...term].every(letter => letter === term[0]);
      const from = same || term.length === 1 ? index + 1 : Math.max(index, 0);
      const ring = [...items.slice(from), ...items.slice(0, from)];
      target = ring.find(node => starts(node, same ? term[0] : term));
      if (!target) return;
    } else return;
    event.preventDefault();
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selector, orientation, loop, typeahead]);
}

/** Visually hidden text that assistive technology still reads. */
export function VisuallyHidden({ children, ...rest }: { children: ReactNode } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span {...rest} style={{
      position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap"
    }}>{children}</span>
  );
}
