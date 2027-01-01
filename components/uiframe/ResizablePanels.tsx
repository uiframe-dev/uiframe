/* UIFrame. MIT licence. */
"use client";

import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ArrowLeft01Icon, ArrowRight01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, useIsoLayoutEffect } from "./core";
import css from "./ResizablePanels.module.css";

export type ResizablePanelsPanel = {
  id: string;
  /** Names the panel for its divider. */
  label: string;
  content: ReactNode;
  /** Starting share. Shares are relative; they need not add up to 100. */
  defaultSize?: number;
  /** Smallest size in px. */
  minSize?: number;
  /** Largest size in px. */
  maxSize?: number;
  /** Dragging well past the minimum, or Enter on the divider, folds the panel away. */
  collapsible?: boolean;
  defaultCollapsed?: boolean;
};

export type ResizablePanelsProps = {
  panels: readonly ResizablePanelsPanel[];
  /** Accessible name of the group. */
  label: string;
  orientation?: "horizontal" | "vertical";
  /** Each panel's share in percent, once a resize has settled. */
  onChange?: (sizes: number[]) => void;
  className?: string;
};

const least = (panel: ResizablePanelsPanel) => panel.minSize ?? 80;

function initial(panels: readonly ResizablePanelsPanel[]) {
  const raw = panels.map(panel => panel.defaultCollapsed && panel.collapsible ? 0 : panel.defaultSize ?? 100 / panels.length);
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map(size => size / sum * 100);
}

/** Minimum sizes in percent, scaled down together when the group is too small to honour them all. */
function floors(panels: readonly ResizablePanelsPanel[], sizes: number[], room: number) {
  const wanted = panels.map((panel, index) => sizes[index] === 0 ? 0 : least(panel));
  const scale = Math.min(1, room / Math.max(1, wanted.reduce((a, b) => a + b, 0)));
  return panels.map(panel => least(panel) * scale / room * 100);
}

/** Holds panels to their maximum and hands the rest to those that may still grow. With no such panel the space stays filled. */
function capped(panels: readonly ResizablePanelsPanel[], sizes: number[], room: number) {
  const most = panels.map((panel, index) => panel.maxSize ? Math.max(panel.maxSize, least(panel)) / room * 100 : sizes[index] === 0 ? 0 : Infinity);
  let next = sizes;
  for (let turn = 0; turn < panels.length; turn++) {
    const over = next.reduce((sum, size, index) => sum + Math.max(0, size - most[index]), 0);
    if (over <= .01) break;
    const open = next.map((size, index) => size > 0 && size < most[index] ? size : 0), total = open.reduce((a, b) => a + b, 0);
    if (!total) break;
    next = next.map((size, index) => Math.min(size, most[index]) + over * open[index] / total);
  }
  return next;
}

/** Keeps panels within their limits: first the maximum, then the minimum, taken from those with room to spare. */
function fit(panels: readonly ResizablePanelsPanel[], given: number[], room: number) {
  const sizes = capped(panels, given, room);
  const low = floors(panels, sizes, room);
  const next = sizes.map((size, index) => size === 0 ? 0 : Math.max(size, low[index]));
  const excess = next.reduce((a, b) => a + b, 0) - 100;
  if (excess <= .01) return sizes;
  const spare = next.map((size, index) => size === 0 ? 0 : size - low[index]);
  const total = spare.reduce((a, b) => a + b, 0) || 1;
  return next.map((size, index) => size - excess * spare[index] / total);
}

/** Past a limit the divider still follows, less and less, and never by more than 28px. */
const stretch = (over: number) => Math.sign(over) * 28 * (1 - 1 / (Math.abs(over) * .4 / 28 + 1));

/** Panels that share a space, with dividers to drag or move with the keyboard. The group needs a definite height. */
export function ResizablePanels({ panels, label, orientation = "horizontal", onChange, className }: ResizablePanelsProps) {
  const group = useRef<HTMLDivElement>(null);
  const [sizes, setSizes] = useState(() => initial(panels));
  const [room, setRoom] = useState(0);
  const [held, setHeld] = useState<number | null>(null);
  const live = useRef(sizes);
  const drag = useRef<{ at: number; sizes: number[]; settled: number[]; last: number; time: number; speed: number } | null>(null);
  const [glide, setGlide] = useState(false);
  const [settled, setSettled] = useState(false);
  const gliding = useRef<ReturnType<typeof setTimeout>>(undefined);
  const before = useRef<Record<string, number>>({});
  const id = useId();
  const across = orientation === "horizontal";
  useEffect(() => () => clearTimeout(gliding.current), []);
  useEffect(() => { const frame = requestAnimationFrame(() => setSettled(true)); return () => cancelAnimationFrame(frame); }, []);

  function apply(next: number[]) { live.current = next; setSizes(next); }
  function commit(next: number[]) { apply(next); onChange?.(next.map(size => Math.round(size * 10) / 10)); }

  useIsoLayoutEffect(() => {
    const node = group.current;
    if (!node) return;
    const measure = () => {
      const size = across ? node.clientWidth : node.clientHeight;
      if (!size) return;
      setRoom(size);
      if (live.current.length !== panels.length) apply(initial(panels));
      if (!drag.current) apply(fit(panels, live.current, size));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [across, panels.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The range a divider may move in, as the share of the panel before it. */
  function range(index: number, from: number[]) {
    const pair = from[index] + from[index + 1], low = floors(panels, from.map((size, at) => at === index || at === index + 1 ? size || 1 : size), room || 1);
    const cap = (at: number) => room && panels[at].maxSize ? panels[at].maxSize! / room * 100 : Infinity;
    const min = Math.min(pair, Math.max(low[index], pair - cap(index + 1)));
    return { pair, low, min, max: Math.max(min, Math.min(pair - low[index + 1], cap(index))) };
  }

  /** Sizes after placing a divider. Well past a foldable panel's minimum, that panel closes. */
  function put(index: number, target: number, from: number[]) {
    const { pair, low, min, max } = range(index, from);
    let share = Math.min(max, Math.max(min, target));
    if (panels[index].collapsible && target < low[index] / 2) share = 0;
    else if (panels[index + 1].collapsible && pair - target < low[index + 1] / 2) share = pair;
    for (const at of [index, index + 1]) if (from[at] > 0) before.current[panels[at].id] = from[at];
    const next = [...from];
    next[index] = share;
    next[index + 1] = pair - share;
    return next;
  }

  function fold(index: number) {
    const now = live.current, pair = now[index] + now[index + 1];
    const shut = now[index] === 0 ? index : now[index + 1] === 0 ? index + 1 : -1;
    if (shut >= 0) {
      const size = Math.min(before.current[panels[shut].id] ?? Math.max(initial(panels.map(panel => ({ ...panel, defaultCollapsed: false })))[shut], 1), pair);
      commit(put(index, shut === index ? size : pair - size, now));
      return;
    }
    const target = panels[index].collapsible ? index : panels[index + 1].collapsible ? index + 1 : -1;
    if (target >= 0) commit(put(index, target === index ? 0 : pair, now));
  }

  function key(event: KeyboardEvent, index: number) {
    const now = live.current;
    if (event.key === "Escape" && drag.current) { event.preventDefault(); apply(drag.current.sizes); drag.current = null; setHeld(null); return; }
    if (event.key === "Enter") { event.preventDefault(); fold(index); return; }
    const step = (event.shiftKey ? 64 : 16) / (room || 1) * 100, { min, max } = range(index, now);
    const back = across ? "ArrowLeft" : "ArrowUp", ahead = across ? "ArrowRight" : "ArrowDown";
    if (event.key !== back && event.key !== ahead && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    if ((event.key === ahead && now[index] === 0) || (event.key === back && now[index + 1] === 0)) { fold(index); return; }
    // At the limit, one more press in the same direction folds a foldable panel.
    if (event.key === back && now[index] <= min + .1 && panels[index].collapsible) { commit(put(index, 0, now)); return; }
    if (event.key === ahead && now[index] >= max - .1 && panels[index + 1].collapsible) { commit(put(index, now[index] + now[index + 1], now)); return; }
    const target = event.key === "Home" ? min : event.key === "End" ? max : now[index] + (event.key === ahead ? step : -step);
    commit(put(index, Math.min(max, Math.max(min, target)), now));
  }

  function grab(event: PointerEvent<HTMLDivElement>, index: number) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const at = across ? event.clientX : event.clientY;
    drag.current = { at, sizes: live.current, settled: live.current, last: at, time: event.timeStamp, speed: 0 };
    setHeld(index);
  }
  function pull(event: PointerEvent, index: number) {
    if (!drag.current || !room) return;
    const start = drag.current, at = across ? event.clientX : event.clientY, moved = at - start.at;
    if (Math.abs(moved) < 2 && live.current === start.sizes) return;
    const time = event.timeStamp - start.time;
    if (time > 0) { start.speed = (at - start.last) / time * 1000; start.last = at; start.time = event.timeStamp; }
    const target = start.sizes[index] + moved / room * 100, settled = put(index, target, start.sizes);
    const shut = (sizes: number[]) => sizes[index] === 0 || sizes[index + 1] === 0;
    if (shut(settled) !== shut(start.settled)) {
      setGlide(true);
      clearTimeout(gliding.current);
      gliding.current = setTimeout(() => setGlide(false), 260);
    }
    start.settled = settled;
    if (shut(settled)) { apply(settled); return; }
    const pair = settled[index] + settled[index + 1];
    const share = Math.min(pair, Math.max(0, settled[index] + stretch((target - settled[index]) / 100 * room) / room * 100));
    const next = [...settled];
    next[index] = share;
    next[index + 1] = pair - share;
    apply(next);
  }
  function drop(index: number, now = 0) {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    setHeld(null);
    setGlide(false);
    // A flick that is already past the minimum finishes the fold.
    const quick = now - start.time < 60 ? start.speed : 0, { settled } = start;
    const pair = settled[index] + settled[index + 1], { low } = range(index, start.sizes);
    if (quick < -700 && panels[index].collapsible && live.current[index] < low[index] - .1) commit(put(index, 0, start.sizes));
    else if (quick > 700 && panels[index + 1].collapsible && live.current[index + 1] < low[index + 1] - .1) commit(put(index, pair, start.sizes));
    else if (live.current !== start.sizes) commit(settled);
    else if (live.current[index] === 0 || live.current[index + 1] === 0) fold(index);
  }

  return (
    <div ref={group} role="group" aria-label={label} className={cx(css.group, css[orientation], className)} data-held={held !== null || undefined} data-glide={glide || undefined} data-unmeasured={!settled || undefined}>
      {panels.map((panel, index) => {
        const size = sizes[index] ?? 0, next = panels[index + 1], after = sizes[index + 1] ?? 0;
        const shut = next && (size === 0 ? panel : after === 0 ? next : null);
        const limits = next && room ? range(index, sizes) : { min: 0, max: 100 };
        const share = shut ? Math.round(size) : Math.round(Math.min(limits.max, Math.max(limits.min, size)));
        // Below its minimum a panel that can fold starts to let go of its content.
        const under = panel.collapsible && room && size ? 1 - Math.min(1, Math.max(0, least(panel) - size / 100 * room) / 40) : undefined;
        return (
          <Fragment key={panel.id}>
            <div
              id={`${id}-${panel.id}`} className={css.panel} inert={size === 0} data-shut={size === 0 || undefined}
              style={{ flexGrow: size, "--least": least(panel) + "px", "--most": panel.maxSize ? Math.max(panel.maxSize, least(panel)) + "px" : undefined } as CSSProperties}
            ><div className={css.content} style={held === null || under === undefined ? undefined : { opacity: under }}>{panel.content}</div></div>
            {next && (
              <div
                role="separator" tabIndex={0} className={css.divider} data-held={held === index || undefined}
                data-shut={shut ? (shut === panel ? "before" : "after") : undefined}
                aria-label={`Resize ${panel.label} and ${next.label}`} aria-orientation={across ? "vertical" : "horizontal"}
                aria-controls={`${id}-${panel.id}`} aria-valuenow={share}
                aria-valuemin={panel.collapsible ? 0 : Math.min(share, Math.round(limits.min))}
                aria-valuemax={Math.max(share, Math.round(next.collapsible ? size + after : limits.max))}
                aria-valuetext={shut ? `${shut.label} hidden. Press Enter to show it.` : `${panel.label} ${share}%`}
                onKeyDown={event => key(event, index)} onPointerDown={event => grab(event, index)} onPointerMove={event => pull(event, index)}
                onPointerUp={event => drop(index, event.timeStamp)} onPointerCancel={() => drop(index)}
                onDoubleClick={() => { if (!shut) commit(fit(panels, initial(panels), room)); }}
              >
                {shut
                  ? (
                    <span className={css.tab}>
                      <HugeiconsIcon icon={shut === panel ? (across ? ArrowRight01Icon : ArrowDown01Icon) : (across ? ArrowLeft01Icon : ArrowUp01Icon)} {...glyph} size={14} />
                    </span>
                  )
                  : <span className={css.grip} />}
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

export default ResizablePanels;
