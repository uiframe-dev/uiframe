/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { animate, useInView } from "motion/react";
import { cx, VisuallyHidden, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./StatsBand.module.css";

/** A tiny drawing under a number. Every kind needs a `summary`, read by assistive tech in its place. */
export type StatsBandVisual = { summary: string } & (
  | { kind: "trend"; values: readonly number[] }
  /** Bars; the ones up to `marked` (an index) are drawn in full colour, the rest quiet. */
  | { kind: "bars"; values: readonly number[]; marked?: number }
  /** A strip of days: true is a normal day, false one with a problem. */
  | { kind: "days"; values: readonly boolean[] }
  /** A field of dots with this share (0 to 1) filled. */
  | { kind: "share"; value: number }
  /** A dotted world map with these places lit, as longitude and latitude. */
  | { kind: "map"; points: readonly (readonly [longitude: number, latitude: number])[] }
);

export type StatsBandItem = {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** "compact" shows 1,240,000 as 1.24M. */
  notation?: "standard" | "compact";
  detail?: ReactNode;
  /** A second line that replaces `detail` while the stat is hovered or focused. */
  context?: ReactNode;
  visual?: StatsBandVisual;
};

export type StatsBandProps = {
  title?: ReactNode;
  description?: ReactNode;
  items: readonly StatsBandItem[];
  layout?: "plain" | "divided";
  /** Where the figures come from, or that they are examples. */
  note?: ReactNode;
  /** Accessible name when there is no title. */
  label?: string;
  locale?: string;
  className?: string;
};

function formatter(item: StatsBandItem, locale: string) {
  const size = Math.abs(item.value);
  const scale = item.notation !== "compact" ? 1 : size >= 1e9 ? 1e9 : size >= 1e6 ? 1e6 : size >= 1e3 ? 1e3 : 1;
  const digits = new Intl.NumberFormat(locale, { minimumFractionDigits: item.decimals ?? 0, maximumFractionDigits: item.decimals ?? 0 });
  const unit = scale === 1 ? ""
    : new Intl.NumberFormat(locale, { notation: "compact" }).formatToParts(scale).find(part => part.type === "compact")?.value ?? "";
  return { unit, write: (value: number) => digits.format(value / scale) };
}

/** Counts up once. The final figure holds the width, so nothing around it moves, and it is all that is ever read out. */
function Figure({ item, run, locale }: { item: StatsBandItem; run: boolean; locale: string }) {
  const node = useRef<HTMLSpanElement>(null);
  const counted = useRef(false);
  const reduced = useReducedMotion();
  const { unit, write } = useMemo(() => formatter(item, locale), [item.value, item.decimals, item.notation, locale]);
  const final = write(item.value);
  const suffix = unit + (item.suffix ?? "");

  useIsoLayoutEffect(() => {
    if (!reduced && !counted.current && node.current) node.current.textContent = write(0);
  }, [reduced, write]);
  useEffect(() => {
    const target = node.current;
    if (!target) return;
    if (reduced || counted.current) { target.textContent = final; return; }
    if (!run) return;
    const count = animate(0, item.value, {
      duration: .9, ease: [.16, 1, .3, 1],
      onUpdate: value => { target.textContent = write(value); },
      onComplete: () => { counted.current = true; target.textContent = final; }
    });
    return () => count.stop();
  }, [run, reduced, final, item.value, write]);

  return (
    <>
      <VisuallyHidden>{item.prefix}{final}{suffix}</VisuallyHidden>
      <span className={css.number} aria-hidden="true">
        {item.prefix && <span className={css.unit}>{item.prefix}</span>}
        <span className={css.digits}><span>{final}</span><span ref={node}>{final}</span></span>
        {suffix && <span className={css.unit}>{suffix}</span>}
      </span>
    </>
  );
}

/** Rough coastlines as longitude, latitude pairs: only good enough to decide which dots of the map are land. */
const coasts: readonly (readonly number[])[] = [
  [-168, 66, -156, 71, -125, 70, -95, 73, -82, 68, -95, 60, -82, 55, -78, 62, -65, 58, -56, 52, -66, 45, -75, 38, -81, 31, -81, 25, -84, 30, -97, 27,
    -97, 20, -90, 21, -87, 16, -83, 9, -78, 8, -85, 11, -95, 15, -106, 21, -113, 30, -122, 36, -124, 47, -133, 56, -150, 60, -165, 55],
  [-72, 79, -20, 79, -22, 70, -43, 60, -53, 67],
  [-78, 8, -62, 10, -50, 1, -35, -6, -40, -20, -48, -27, -58, -36, -66, -44, -70, -55, -74, -48, -71, -30, -70, -18, -81, -5],
  [-17, 15, -10, 31, -5, 36, 10, 37, 20, 32, 33, 31, 37, 20, 43, 11, 51, 12, 40, -4, 40, -15, 33, -27, 26, -34, 18, -34, 12, -17, 9, 0, 8, 5, -8, 5],
  [43, -15, 51, -13, 48, -26, 43, -25],
  [-10, 36, -9, 43, -1, 44, -4, 48, 4, 52, 9, 57, 5, 59, 6, 63, 15, 69, 28, 71, 42, 67, 60, 69, 72, 73, 104, 77, 140, 73, 170, 70, 180, 68, 180, 64,
    163, 58, 157, 52, 155, 60, 140, 54, 128, 40, 127, 35, 122, 39, 121, 30, 110, 20, 106, 10, 100, 13, 103, 2, 98, 8, 94, 17, 88, 22, 80, 14, 77, 8,
    73, 18, 66, 25, 57, 26, 50, 30, 56, 25, 59, 22, 52, 16, 44, 13, 39, 21, 34, 30, 36, 36, 27, 37, 28, 41, 23, 37, 19, 42, 13, 45, 17, 40, 12, 42,
    8, 44, 0, 40, -2, 37],
  [-8, 50, 2, 51, -1, 59, -8, 58],
  [130, 31, 141, 35, 146, 44, 140, 45, 136, 37],
  [96, 5, 106, -6, 115, -9, 119, -4, 119, 6, 109, 2, 104, -1],
  [131, -1, 141, -2, 150, -10, 140, -8],
  [119, 18, 124, 18, 127, 8, 122, 6],
  [114, -22, 122, -18, 131, -11, 137, -16, 142, -11, 153, -26, 150, -37, 140, -38, 130, -32, 116, -35],
  [167, -47, 173, -34, 179, -38, 172, -47]
];
const world = { columns: 60, rows: 23, west: -168, north: 77, step: 5.8 };

function onLand(longitude: number, latitude: number) {
  return coasts.some(shape => {
    let inside = false;
    for (let at = 0, before = shape.length - 2; at < shape.length; before = at, at += 2) {
      const x = shape[at]!, y = shape[at + 1]!, px = shape[before]!, py = shape[before + 1]!;
      if (y > latitude !== py > latitude && longitude < (px - x) * (latitude - y) / (py - y) + x) inside = !inside;
    }
    return inside;
  });
}
let land: readonly (readonly [number, number])[] | undefined;
const landDots = () => land ??= Array.from({ length: world.columns * world.rows }, (_, index) => [index % world.columns, Math.floor(index / world.columns)] as const)
  .filter(([column, row]) => onLand(world.west + (column + .5) * world.step, world.north - (row + .5) * world.step));

function WorldMap({ points }: { points: readonly (readonly [number, number])[] }) {
  // A place lights the nearest land dot, so a harbour town never floats in the sea.
  const lit = useMemo(() => {
    const cells = points.map(([longitude, latitude]) => {
      const column = (longitude - world.west) / world.step - .5, row = (world.north - latitude) / world.step - .5;
      return landDots().reduce((best, dot) => Math.hypot(dot[0] - column, dot[1] - row) < Math.hypot(best[0] - column, best[1] - row) ? dot : best);
    });
    return [...new Set(cells)].sort((a, b) => a[0] - b[0]);
  }, [points]);
  return (
    <svg className={css.map} viewBox={`0 0 ${world.columns} ${world.rows}`} preserveAspectRatio="xMinYMax meet">
      {landDots().filter(dot => !lit.includes(dot)).map(([column, row]) => <circle key={`${column}-${row}`} cx={column + .5} cy={row + .5} r={.3} />)}
      {lit.map(([column, row], index) => (
        <g key={`${column}-${row}`} data-on="" style={{ transitionDelay: `${300 + index * 60}ms` }}>
          <circle cx={column + .5} cy={row + .5} r={1.05} /><circle cx={column + .5} cy={row + .5} r={.55} />
        </g>
      ))}
    </svg>
  );
}

function Visual({ visual }: { visual: StatsBandVisual }) {
  let drawing: ReactNode;
  if (visual.kind === "trend") {
    const low = Math.min(...visual.values), spread = Math.max(...visual.values) - low || 1;
    const last = Math.max(visual.values.length - 1, 1);
    const path = visual.values.map((value, index) =>
      `${index ? "L" : "M"}${(index / last * 100).toFixed(2)} ${(37 - (value - low) / spread * 34).toFixed(2)}`).join("");
    const end = 37 - ((visual.values.at(-1) ?? low) - low) / spread * 34;
    drawing = (
      <div className={css.trend}>
        <svg viewBox="0 0 100 40" preserveAspectRatio="none">
          <path className={css.area} d={`${path}V40H0Z`} />
          <path className={css.line} d={path} vectorEffect="non-scaling-stroke" />
        </svg>
        <i style={{ top: `${end / 40 * 100}%` }} />
      </div>
    );
  } else if (visual.kind === "share") {
    const columns = 25, rows = 6, filled = Math.round(Math.min(Math.max(visual.value, 0), 1) * columns * rows);
    // Filled column by column, so the edge of the share reads from left to right.
    drawing = (
      <svg className={css.dots} viewBox={`0 0 ${columns} ${rows}`} preserveAspectRatio="xMinYMax meet">
        {Array.from({ length: columns * rows }, (_, index) => (
          <circle key={index} cx={Math.floor(index / rows) + .5} cy={index % rows + .5} r={.32} data-on={index < filled || undefined} />
        ))}
      </svg>
    );
  } else if (visual.kind === "map") {
    drawing = <WorldMap points={visual.points} />;
  } else {
    const peak = visual.kind === "bars" ? Math.max(...visual.values, 0) || 1 : 1;
    drawing = (
      <div className={css.bars} data-kind={visual.kind}>
        {visual.values.map((value, index) => (
          <i key={index}
            data-on={(visual.kind === "bars" ? index <= (visual.marked ?? visual.values.length) : value === false) || undefined}
            style={{ height: typeof value === "number" ? `${Math.max(4, value / peak * 100)}%` : value ? "100%" : "55%" }} />
        ))}
      </div>
    );
  }
  return <div className={css.visual} data-kind={visual.kind} role="img" aria-label={visual.summary}>{drawing}</div>;
}

/** Three or four headline figures, each with room for the small picture that backs it up. */
export function StatsBand({
  title, description, items, layout = "plain", note, label = "Key figures", locale = "en-US", className
}: StatsBandProps) {
  const id = useId();
  const list = useRef<HTMLDListElement>(null);
  const seen = useInView(list, { once: true, amount: .3 });
  const count = Math.min(items.length, 4);
  return (
    <section className={cx(css.root, className)} data-seen={seen || undefined} aria-labelledby={title ? id : undefined} aria-label={title ? undefined : label}>
      <div className={css.inner}>
        {(title || description) && (
          <header className={css.head}>
            {title && <h2 id={id}>{title}</h2>}
            {description && <p>{description}</p>}
          </header>
        )}
        <dl ref={list} className={css.grid} data-layout={layout} data-count={count} style={{ "--count": count } as CSSProperties}>
          {items.map(item => (
            <div key={item.label} className={css.stat} tabIndex={item.context ? 0 : undefined} data-swap={(item.context && item.detail) ? "" : undefined}>
              <dt>{item.label}</dt>
              <dd className={css.figure}><Figure item={item} run={seen} locale={locale} /></dd>
              {(item.detail || item.context) && (
                <dd className={css.caption}>
                  {item.detail && <span className={css.detail}>{item.detail}</span>}
                  {item.context && <span className={css.context}>{item.context}</span>}
                </dd>
              )}
              {item.visual && <dd className={css.slot}><Visual visual={item.visual} /></dd>}
            </div>
          ))}
        </dl>
        {note && <p className={css.note}>{note}</p>}
      </div>
    </section>
  );
}

export default StatsBand;
