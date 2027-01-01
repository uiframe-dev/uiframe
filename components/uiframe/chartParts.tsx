/* UIFrame. MIT licence. */
"use client";

// The shared grammar of the charts: series colours, measuring, morphing, scrubbing, the legend and the hidden table.
// A new chart starts from these and from chartMath.ts, so it matches its siblings without extra work.
import { animate, motion } from "motion/react";
import { useEffect, useId, useReducer, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from "react";
import { clamp, mix, resample } from "./chartMath";
import { cx, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./chartParts.module.css";

/** Class names every chart uses for its frame, grid lines, axis text and hidden content. */
export const chart = css;

export type ChartTone = "accent" | "green" | "amber" | "red" | "neutral";

const tones: Record<ChartTone, string> = {
  accent: "var(--uf-accent)", green: "var(--uf-green)", amber: "var(--uf-amber)", red: "var(--uf-red)", neutral: "var(--uf-ink-3)"
};
const order: ChartTone[] = ["accent", "green", "amber", "red", "neutral"];

/** Colour of the series at an index. Past the fifth, the same hues come back lighter. */
export function seriesColor(index: number, override?: string): string {
  if (override) return tones[override as ChartTone] ?? override;
  const base = tones[order[index % order.length]];
  return index < order.length ? base : `color-mix(in oklab, ${base} 50%, var(--uf-surface))`;
}

/** Hands a series colour to CSS as --tone. */
export function toneStyle(color: string, more?: CSSProperties): CSSProperties {
  return { "--tone": color, ...more } as CSSProperties;
}

/** Width of an element in pixels, kept current. 0 until it has been measured. */
export function useWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useIsoLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setWidth(Math.floor(node.clientWidth));
    update();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(update);
    watch.observe(node);
    return () => watch.disconnect();
  }, [ref]);
  return width;
}

/** Keeps a chart's place in the first HTML, while its width is still unknown, so nothing below it moves later. Below `under` pixels the chart is `narrow` high. */
export function ChartRoom({ height, narrow, under = 0 }: { height: number | string; narrow?: number; under?: number }) {
  const step = narrow === undefined || typeof height === "string" ? 0 : height - narrow;
  // One height that changes at one width, without a query of its own for every chart.
  const tall = step ? `calc(${narrow}px ${step < 0 ? "-" : "+"} clamp(0px, (100cqi - ${under - .5}px) * 999, ${Math.abs(step)}px))` : height;
  return <span className={css.room} aria-hidden="true"><i style={{ height: tall }} /></span>;
}

export type Shapes = Record<string, readonly number[]>;
type MorphOptions = {
  /** Holds every shape at its `enter` state until true. */
  ready?: boolean;
  /** Jumps straight to the target, for values that follow the pointer. */
  instant?: boolean;
  /** Seconds. */
  duration?: number;
  /** Where a new key starts. `before` holds the shapes on screen, or null on first render. Defaults to its target. */
  enter?: (key: string, goal: readonly number[], before: Shapes | null) => readonly number[];
};

function fit(before: Shapes | null, target: Shapes, enter: MorphOptions["enter"]): Shapes {
  const out: Record<string, readonly number[]> = {};
  for (const key of Object.keys(target)) {
    const goal = target[key], old = before?.[key];
    out[key] = old ? (old.length === goal.length ? old : resample(old, goal.length)) : enter?.(key, goal, before) ?? goal;
  }
  return out;
}

/** Numbers that travel to their new values. Geometry computed from the result morphs, whatever shape it has,
 *  and an interrupted change carries on from what is on screen. Reduced motion lands at once. */
export function useMorph(target: Shapes, { ready = true, instant = false, duration = .5, enter }: MorphOptions = {}): Shapes {
  const calm = useReducedMotion();
  const still = Boolean(calm) || instant;
  const shown = useRef<Shapes | null>(null);
  const [, repaint] = useReducer((count: number) => count + 1, 0);
  const latest = useRef({ target, enter });
  latest.current = { target, enter };
  const signature = JSON.stringify(target);

  useIsoLayoutEffect(() => {
    const goal = latest.current.target;
    if (still) { shown.current = goal; return; }
    const from = fit(shown.current, goal, shown.current || !ready ? latest.current.enter : undefined);
    shown.current = from;
    if (!ready || JSON.stringify(from) === signature) return;
    const run = animate(0, 1, {
      duration, ease: [.22, 1, .36, 1],
      onUpdate(t) {
        const next: Record<string, readonly number[]> = {};
        for (const key of Object.keys(goal)) next[key] = goal[key].map((value, i) => mix(from[key][i], value, t));
        shown.current = t >= 1 ? goal : next;
        repaint();
      }
    });
    return () => run.stop();
  }, [signature, ready, still, duration]);

  return still ? target : fit(shown.current, target, shown.current || !ready ? enter : undefined);
}

/** Uncovers its children from left to right the first time the chart is seen. Reduced motion shows them at once. */
export function Reveal({ seen, width, height, children }: { seen: boolean; width: number; height: number; children: ReactNode }) {
  const id = "uf-reveal-" + useId().replace(/\W/g, "");
  const calm = useReducedMotion();
  const [done, setDone] = useState(false);
  if (calm || done) return <g>{children}</g>;
  return (
    <g clipPath={`url(#${id})`}>
      <clipPath id={id}>
        <motion.rect
          x={-10} y={-20} height={height + 40}
          initial={false}
          animate={{ width: seen ? width + 20 : 0 }}
          transition={{ duration: .9, ease: [.45, 0, .2, 1] }}
          onAnimationComplete={() => { if (seen) setDone(true); }}
        />
      </clipPath>
      {children}
    </g>
  );
}

/** How long a reading stays after the finger that made it lifts. */
const linger = 2400;

/** Pointer reading for a plot: a mouse reads on hover; a finger reads where it taps or drags, and the reading stays a moment after it lifts. */
export function useScrub(onMove: (x: number, y: number) => void, onLeave: () => void) {
  const leave = useRef(onLeave);
  leave.current = onLeave;
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const read = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onMove(clamp(event.clientX - box.left, 0, box.width), clamp(event.clientY - box.top, 0, box.height));
  };
  return {
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === "mouse" || event.currentTarget.hasPointerCapture(event.pointerId)) read(event);
    },
    onPointerDown(event: PointerEvent<HTMLElement>) {
      window.clearTimeout(timer.current);
      if (event.pointerType !== "mouse") event.currentTarget.setPointerCapture(event.pointerId);
      read(event);
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (event.pointerType !== "mouse") timer.current = window.setTimeout(() => leave.current(), linger);
    },
    onPointerCancel: onLeave,
    onPointerLeave(event: PointerEvent<HTMLElement>) { if (event.pointerType === "mouse") onLeave(); }
  };
}

/** Next index for a reading key: arrows step, Page keys jump, Home and End go to the ends, Escape gives null.
 *  undefined means the key is not ours. From rest, any step starts on the last point. */
export function readKey(key: string, current: number | null, count: number, jump = Math.max(1, Math.round(count / 6))): number | null | undefined {
  if (key === "Escape") return current === null ? undefined : null;
  if (!count) return undefined;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -jump, PageUp: jump }[key];
  if (step === undefined) return undefined;
  return current === null ? count - 1 : clamp(current + step, 0, count - 1);
}

export type ChartLegendItem = { key: string; label: string; color: string; dashed?: boolean; block?: boolean; hidden?: boolean };

/** Names the series. With `onToggle` each name shows and hides its series; with `onPreview` hover and focus isolate it. */
export function ChartLegend({ items, label = "Series", onToggle, onPreview }: {
  items: readonly ChartLegendItem[]; label?: string; onToggle?: (key: string) => void; onPreview?: (key: string | null) => void;
}) {
  return (
    <div className={css.legend} role="group" aria-label={label} data-toggles={onToggle ? "" : undefined}>
      {items.map(item => {
        const body = (
          <>
            <span className={css.swatch} data-dashed={item.dashed || undefined} data-block={item.block || undefined} aria-hidden="true" />
            <span className={css.name}>{item.label}</span>
          </>
        );
        if (!onToggle) return <span key={item.key} className={css.entry} style={toneStyle(item.color)}>{body}</span>;
        return (
          <button
            key={item.key} type="button" className={cx(css.entry, css.toggle)} style={toneStyle(item.color)}
            aria-pressed={!item.hidden} onClick={() => onToggle(item.key)}
            onPointerEnter={event => { if (event.pointerType === "mouse") onPreview?.(item.key); }}
            onPointerLeave={() => onPreview?.(null)}
            onFocus={event => { if (event.currentTarget.matches(":focus-visible")) onPreview?.(item.key); }}
            onBlur={() => onPreview?.(null)}
          >{body}</button>
        );
      })}
    </div>
  );
}

/** The same numbers as a table, for screen readers. */
export function ChartTable({ caption, head, rows }: {
  caption: string; head: readonly string[]; rows: readonly { key: string; cells: readonly ReactNode[] }[];
}) {
  return (
    <div className={css.hidden}>
      <table>
        <caption>{caption}</caption>
        <thead><tr>{head.map((name, i) => <th key={i} scope="col">{name}</th>)}</tr></thead>
        <tbody>
          {rows.map(row => (
            <tr key={row.key}>{row.cells.map((cell, i) => i ? <td key={i}>{cell}</td> : <th key={i} scope="row">{cell}</th>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Centred words where the marks would be: nothing to show, or every series hidden. */
export function ChartMessage({ children }: { children: ReactNode }) {
  return <p className={css.message}>{children}</p>;
}
