/* UIFrame. MIT licence. */
"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { clamp, extent, formatNumber, formatShare, squarify, sum, type Box } from "./chartMath";
import { chart, ChartMessage, ChartTable, seriesColor, toneStyle, useMorph, useWidth, type Shapes } from "./chartParts";
import { ChartTooltip } from "./ChartTooltip";
import { cx, useControllable, VisuallyHidden } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./Treemap.module.css";

export type TreemapNode = {
  /** Stable and unique across the tree, so a tile morphs instead of being rebuilt. */
  id: string;
  label: string;
  /** Size of a leaf. A branch is the sum of its children. */
  value?: number;
  /** Shading measure of a leaf, such as growth. */
  color?: number;
  children?: readonly TreemapNode[];
};

export type TreemapProps = {
  data: TreemapNode;
  /** What the whole is. Names the chart. */
  label: string;
  formatValue?: (value: number) => string;
  /** Names the shading measure, such as "Growth". Leave it out for one depth of colour. */
  colorLabel?: string;
  formatColor?: (value: number) => string;
  /** Range of the shading measure. Defaults to the range of the leaves. */
  colorDomain?: readonly [number, number];
  /** Id of the node that fills the view. */
  focus?: string;
  defaultFocus?: string;
  onFocusChange?: (id: string) => void;
  height?: number;
  emptyLabel?: string;
  className?: string;
};

type Tile = { node: TreemapNode; parent: Tile | null; path: string[]; value: number; measure: number | null; tone: string; children: Tile[] };
type Rect = readonly number[]; // x, y, width, height as fractions of the view

const view: Rect = [0, 0, 1, 1];
/** Shades of a tile. The deepest still leaves its label readable in dark mode. */
const depths = [16, 24, 32, 40, 48];
const reach = 44;

function grow(node: TreemapNode, parent: Tile | null, tone: string): Tile {
  const tile: Tile = { node, parent, path: parent ? [...parent.path, node.label] : [node.label], value: 0, measure: node.color ?? null, tone, children: [] };
  tile.children = (node.children ?? []).map((child, i) => grow(child, tile, parent ? tone : seriesColor(i)));
  if (tile.children.length) {
    tile.value = sum(tile.children.map(child => child.value));
    // A branch is shaded by the average of its leaves, weighted by size.
    const rated = tile.children.filter(child => child.measure !== null), weight = sum(rated.map(child => child.value));
    tile.measure = weight ? sum(rated.map(child => child.measure! * child.value)) / weight : null;
  } else tile.value = Math.max(0, node.value ?? 0);
  return tile;
}

function flatten(tile: Tile): Tile[] { return [tile, ...tile.children.flatMap(flatten)]; }

/** Places the focused node's children, and theirs inside them where there is room. */
function lay(focus: Tile, width: number, height: number): Record<string, Rect> {
  const out: Record<string, Rect> = {};
  if (!width) return out;
  const keep = (tile: Tile, box: Box) => { out[tile.node.id] = [box.x / width, box.y / height, box.width / width, box.height / height]; };
  const boxes = squarify(focus.children.map(child => child.value), { x: 0, y: 0, width, height });
  focus.children.forEach((child, i) => {
    const box = boxes[i];
    if (!child.value) return;
    keep(child, box);
    if (!child.children.length || box.width < 56 || box.height < 60) return;
    const inside = squarify(child.children.map(leaf => leaf.value), { x: box.x + 3, y: box.y + 26, width: box.width - 6, height: box.height - 29 });
    child.children.forEach((leaf, j) => { if (leaf.value) keep(leaf, inside[j]); });
  });
  return out;
}

/** Carries a rectangle along with the zoom that takes `from` to `to`. */
function carry(rect: Rect, from: Rect, to: Rect): Rect {
  const sx = to[2] / from[2], sy = to[3] / from[3];
  return [to[0] + (rect[0] - from[0]) * sx, to[1] + (rect[1] - from[1]) * sy, rect[2] * sx, rect[3] * sy];
}

type Trip = { focus: string; arriving: Record<string, Rect>; leaving: Record<string, Rect> };

export function Treemap({
  data, label, formatValue = value => formatNumber(value), colorLabel, formatColor = value => formatNumber(value), colorDomain,
  focus, defaultFocus, onFocusChange, height = 420, emptyLabel = "No data yet", className
}: TreemapProps) {
  const stage = useRef<HTMLDivElement>(null);
  const width = useWidth(stage);
  const [current, setCurrent] = useControllable(focus, defaultFocus ?? data.id, onFocusChange);
  const [reading, setReading] = useState<{ id: string; x: number; y: number } | null>(null);
  const [stop, setStop] = useState<string | null>(null);
  const moveFocus = useRef<string | null>(null);

  const { root, tiles, byId } = useMemo(() => {
    const root = grow(data, null, seriesColor(0)), tiles = flatten(root);
    return { root, tiles, byId: new Map(tiles.map(tile => [tile.node.id, tile])) };
  }, [data]);
  const here = byId.get(current)?.children.length ? byId.get(current)! : root;
  const hereId = here.node.id;
  const layout = useMemo(() => lay(here, width, height), [here, width, height]);

  // One zoom moves every tile: the new view is laid out, and tiles on neither side of it travel along the same path.
  const [stored, setTrip] = useState<Trip>({ focus: hereId, arriving: {}, leaving: {} });
  let trip = stored;
  if (stored.focus !== hereId) {
    const old = byId.get(stored.focus), before = old ? lay(old, width, height) : {};
    trip = { focus: hereId, arriving: {}, leaving: {} };
    let from: Rect | undefined = before[hereId], to: Rect | undefined = from && view;
    if (!from) for (let up: Tile | null = old ?? null; up; up = up.parent) if (layout[up.node.id]) { from = view; to = layout[up.node.id]; break; }
    if (from && to) {
      for (const id of Object.keys(layout)) if (!before[id]) trip.arriving[id] = carry(layout[id], to, from);
      for (const id of Object.keys(before)) if (!layout[id]) trip.leaving[id] = carry(before[id], from, to);
    }
    setTrip(trip);
  }
  const target: Shapes = { ...trip.leaving, ...layout };
  const morph = useMorph(target, { duration: .55, enter: (key, goal) => trip.arriving[key] ?? goal });

  const leaves = tiles.filter(tile => !tile.children.length && tile.measure !== null);
  const [low, high] = colorDomain ?? extent(leaves.map(tile => tile.measure!));
  const depthOf = (tile: Tile) => colorLabel && tile.measure !== null && high > low ? clamp(Math.floor(((tile.measure - low) / (high - low)) * 5), 0, 4) : 2;

  const share = (tile: Tile) => tile.parent?.value ? tile.value / tile.parent.value : 1;
  const describe = (tile: Tile) => [
    tile.node.label, formatValue(tile.value), tile.parent && `${formatShare(share(tile))} of ${tile.parent.node.label}`,
    colorLabel && tile.measure !== null && `${colorLabel} ${formatColor(tile.measure)}`
  ].filter(Boolean).join(", ");

  const tops = here.children.filter(child => layout[child.node.id]);
  const topOf = (id: string) => { let tile = byId.get(id) ?? null; while (tile && tile.parent !== here) tile = tile.parent; return tile; };
  const home = tops.some(tile => tile.node.id === stop) ? stop : tops[0]?.node.id;

  function go(id: string, keyboard: boolean) {
    const next = byId.get(id);
    if (!next?.children.length || id === hereId) return;
    // Going in, focus lands on the first tile; going out, on the tile we came from.
    let back: Tile | null = here;
    while (back && back.parent !== next) back = back.parent;
    const land = back?.node.id ?? next.children.reduce((a, b) => b.value > a.value ? b : a).node.id;
    setStop(land);
    moveFocus.current = keyboard ? land : null;
    setReading(null);
    setCurrent(id);
  }
  useEffect(() => {
    if (!moveFocus.current) return;
    stage.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(moveFocus.current)}"]`)?.focus({ preventScroll: true });
    moveFocus.current = null;
  }, [hereId]);

  // A finger reads first and opens second, because the tiles inside a branch are often too small to aim at.
  const finger = useRef(false);
  useEffect(() => {
    if (!reading) return;
    const away = (event: globalThis.PointerEvent) => { if (!stage.current?.contains(event.target as Node)) setReading(null); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [reading]);
  /** The tile a tap means: small ones answer within 44px, and the smallest one in reach wins. */
  function tileNear(x: number, y: number) {
    let best: string | undefined, least = Infinity;
    for (const [id, rect] of Object.entries(layout)) {
      const w = rect[2] * width, h = rect[3] * height;
      const dx = Math.abs(x - (rect[0] * width + w / 2)), dy = Math.abs(y - (rect[1] * height + h / 2));
      if (dx <= Math.max(w, reach) / 2 && dy <= Math.max(h, reach) / 2 && w * h < least) { best = id; least = w * h; }
    }
    return best;
  }

  const idAt = (event: { target: EventTarget }) => (event.target as HTMLElement).closest<HTMLElement>("[data-id]")?.dataset.id;
  function point(event: PointerEvent) {
    const id = idAt(event);
    if (!id || !stage.current) { setReading(null); return; }
    const box = stage.current.getBoundingClientRect();
    setReading({ id, x: event.clientX - box.left, y: event.clientY - box.top });
  }
  function keys(event: KeyboardEvent) {
    const now = tops.find(tile => tile.node.id === idAt(event));
    if ((event.key === "Escape" || event.key === "Backspace") && here.parent) { event.preventDefault(); go(here.parent.node.id, true); return; }
    if (!now) return;
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    let next: Tile | undefined;
    if (event.key === "Home") next = tops[0];
    else if (event.key === "End") next = tops[tops.length - 1];
    else if (way) {
      const centre = (tile: Tile) => { const [x, y, w, h] = layout[tile.node.id]; return [(x + w / 2) * width, (y + h / 2) * height]; };
      const [cx0, cy0] = centre(now);
      let best = Infinity;
      for (const tile of tops) {
        const [x, y] = centre(tile), along = (x - cx0) * way[0] + (y - cy0) * way[1], across = Math.abs((x - cx0) * way[1]) + Math.abs((y - cy0) * way[0]);
        if (tile !== now && along > 1 && along + across * 2 < best) { best = along + across * 2; next = tile; }
      }
    } else return;
    event.preventDefault();
    if (!next) return;
    setStop(next.node.id);
    stage.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(next.node.id)}"]`)?.focus({ preventScroll: true });
  }

  const trail: Tile[] = [];
  for (let tile: Tile | null = here; tile; tile = tile.parent) trail.unshift(tile);
  const read = reading ? byId.get(reading.id) : undefined;
  const lit = read && topOf(read.node.id);

  function face(id: string, ghost: boolean) {
    const tile = byId.get(id), rect = morph[id];
    if (!tile || !rect) return null;
    // Tiles share a 3px gap. The view is laid out one gap larger, so the outer edges meet the edges of the stage.
    const across = width + 3, down = height + 3;
    const w = Math.max(0, rect[2] * across - 3), h = Math.max(0, rect[3] * down - 3), top = tile.parent === here;
    // A frame holds its children; without room for them, the branch is one solid tile.
    const frame = tile.children.some(child => layout[child.node.id]) && top;
    const style = toneStyle(tile.tone, { translate: `${rect[0] * across + 1.5}px ${rect[1] * down + 1.5}px`, width: w, height: h, "--depth": depths[depthOf(tile)] + "%" } as React.CSSProperties);
    // A name cut to a letter or two says nothing, so a tile that narrow stays blank and its tooltip names it.
    const named = h >= 28 && w > Math.min(tile.node.label.length, 6) * 6.6 + 16;
    const words = named && (
      <>
        <span className={css.name}>{tile.node.label}</span>
        {(frame ? w > 150 : w > formatValue(tile.value).length * 7 + 16 && h >= 44) && <span className={css.amount}>{formatValue(tile.value)}</span>}
      </>
    );
    if (ghost) return <span key={id} className={cx(css.tile, css.leaving)} style={style} data-bare={!named || undefined} aria-hidden="true">{words}</span>;
    if (!top) return <span key={id} data-id={id} className={css.tile} style={style} data-bare={!named || undefined} data-dim={(lit && topOf(id) !== lit) || undefined} data-lit={read === tile || undefined} aria-hidden="true">{words}</span>;
    return (
      <button
        key={id} type="button" data-id={id} className={css.tile} style={style} tabIndex={id === home ? 0 : -1} aria-label={describe(tile) + (tile.children.length ? ". Opens" : "")}
        data-frame={frame || undefined} data-bare={!named || undefined} data-branch={tile.children.length ? "" : undefined} data-dim={(lit && tile !== lit) || undefined} data-lit={read === tile || undefined}
        onFocus={event => {
          setStop(id);
          const [x, y, wide, tall] = layout[id];
          if (event.currentTarget.matches(":focus-visible")) setReading({ id, x: (x + wide / 2) * width, y: (y + tall / 2) * height });
        }}
        onBlur={() => setReading(null)}
      >{words}</button>
    );
  }

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label}>
      <div className={css.bar}>
        <nav aria-label={`${label} levels`} className={css.trail}>
          <ol>
            {trail.map(tile => (
              <li key={tile.node.id}>
                {tile === here
                  ? <span className={css.here} aria-current="location">{tile.node.label}</span>
                  : <button type="button" className={css.crumb} onClick={event => go(tile.node.id, event.detail === 0)}>{tile.node.label}</button>}
              </li>
            ))}
          </ol>
        </nav>
        <span className={css.total}><VisuallyHidden>{formatValue(here.value)}</VisuallyHidden><CountdownDigits value={formatValue(here.value)} /></span>
      </div>
      <div
        ref={stage} className={css.stage} style={{ height }} role="group" aria-label={`${label}, ${here.node.label}. Arrow keys move between tiles, Enter opens one, Escape goes back.`}
        onKeyDown={keys} onPointerMove={event => { if (event.pointerType === "mouse") point(event); }} onPointerDown={event => { finger.current = event.pointerType === "touch"; }} onPointerLeave={event => { if (event.pointerType === "mouse") setReading(null); }}
        onClick={event => {
          if (finger.current && event.detail > 0) {
            const box = event.currentTarget.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top;
            const hit = tileNear(x, y), branch = hit ? topOf(hit) : null;
            if (!hit) setReading(null);
            else if (reading?.id === hit && branch?.children.length) go(branch.node.id, false);
            else setReading({ id: hit, x, y });
            return;
          }
          const id = idAt(event), tile = id ? topOf(id) : null;
          if (tile?.children.length) go(tile.node.id, event.detail === 0);
          else if (event.detail > 0) point(event as unknown as PointerEvent);
        }}
      >
        <div className={css.clip}>
          {Object.keys(trip.leaving).filter(id => !layout[id]).map(id => face(id, true))}
          {Object.keys(layout).map(id => face(id, false))}
        </div>
        {!here.value && <ChartMessage>{emptyLabel}</ChartMessage>}
        <ChartTooltip
          open={Boolean(read)} x={reading?.x ?? 0} y={reading?.y ?? 0} title={read && read.path.slice(1, -1).join(" / ") || undefined}
          rows={read ? [
            { key: "value", label: read.node.label, value: formatValue(read.value), color: read.tone, strong: true },
            { key: "share", label: `Share of ${read.parent?.node.label ?? "total"}`, value: formatShare(share(read), 1) },
            ...(colorLabel && read.measure !== null ? [{ key: "measure", label: colorLabel, value: formatColor(read.measure) }] : [])
          ] : []}
          note={finger.current && lit?.children.length ? `Tap again to open ${lit.node.label}` : undefined}
        />
      </div>
      {colorLabel && high > low && (
        <div className={css.scale} aria-hidden="true">
          <span>{colorLabel}</span><span>{formatColor(low)}</span>
          <span className={css.steps}>{depths.map(depth => <span key={depth} className={css.step} style={toneStyle(here === root ? seriesColor(0) : here.tone, { "--depth": depth + "%" } as React.CSSProperties)} />)}</span>
          <span>{formatColor(high)}</span>
        </div>
      )}
      <ChartTable
        caption={label} head={["Path", "Value", "Share of parent", ...(colorLabel ? [colorLabel] : [])]}
        rows={tiles.slice(1).map(tile => ({
          key: tile.node.id, cells: [tile.path.slice(1).join(", "), formatValue(tile.value), formatShare(share(tile), 1), ...(colorLabel ? [tile.measure === null ? "No data" : formatColor(tile.measure)] : [])]
        }))}
      />
    </figure>
  );
}

export default Treemap;
