/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { Button } from "./Button";
import { StatePanel } from "./StatePanel";
import { cx, springs, useControllable, useRoving, useReducedMotion } from "./core";
import css from "./EmptyStates.module.css";

export type EmptyStatesArt = "no-results" | "offline" | "caught-up" | "not-found";
export type EmptyStatesCopy = { title: string; description: string; action?: string };
export type EmptyStatesScene = EmptyStatesCopy & {
  /** Unique within the block. */
  id: string;
  /** Tab text. */
  label: string;
  art: EmptyStatesArt;
  /** Description while the action runs. */
  pending?: string;
  /** Copy after the action succeeded. Without it the scene stays as it was. */
  resolved?: EmptyStatesCopy;
  /** Description after the action failed. */
  failed?: string;
};
export type EmptyStatesProps = {
  /** One scene shows without tabs, which is how a real screen uses it. */
  scenes?: readonly EmptyStatesScene[];
  value?: string;
  defaultValue?: string;
  onChange?: (id: string) => void;
  /** Runs the scene's action. Return a promise to show the pending state, reject it to show `failed`. */
  onAction?: (id: string, resolved: boolean) => void | Promise<void>;
  /** Drops the edge and background when the block sits inside another surface. */
  flush?: boolean;
  /** Accessible name of the tab list. */
  label?: string;
  className?: string;
};

export const emptyStatesScenes: readonly EmptyStatesScene[] = [
  {
    id: "no-results", art: "no-results", label: "No results", title: "No matching records",
    description: "Nothing matches the current search and filters.", action: "Clear filters"
  },
  {
    id: "offline", art: "offline", label: "Offline", title: "You are offline",
    description: "Your edits stay on this device until you reconnect.", action: "Try again", pending: "Reconnecting…",
    failed: "Still offline. Check your connection and try again."
  },
  {
    id: "caught-up", art: "caught-up", label: "Caught up", title: "All caught up",
    description: "New messages will appear here.", action: "Check again", pending: "Checking for new messages…",
    failed: "Could not check for messages. Try again."
  },
  {
    id: "not-found", art: "not-found", label: "Not found", title: "Page not found",
    description: "It may have been moved or deleted.", action: "Search for it", pending: "Searching…",
    failed: "The search did not finish. Try again."
  }
];

type Box = [x: number, y: number, width: number, height: number, radius: number, opacity: number];
type Pose = {
  back: string; front: string;
  /** One field, then three rows of a dot, two bars and a chip. */
  parts: Box[];
  lens: [cx: number, cy: number, r: number];
  arm: [x1: number, y1: number, x2: number, y2: number, opacity: number];
  wire: string;
  mark: string;
};

const samples = 200;
/** Any closed outline becomes the same number of points, which is what lets a sheet of paper turn into a cloud or a map. */
function outline(corners: readonly (readonly [number, number])[], round: number) {
  const path: [number, number][] = [];
  corners.forEach(([x, y], index) => {
    const [px, py] = corners.at(index - 1)!, [nx, ny] = corners[(index + 1) % corners.length]!;
    const before = Math.hypot(px - x, py - y), after = Math.hypot(nx - x, ny - y), cut = Math.min(round, before / 2, after / 2);
    const ax = x + (px - x) / before * cut, ay = y + (py - y) / before * cut, bx = x + (nx - x) / after * cut, by = y + (ny - y) / after * cut;
    for (let step = 0; step <= 8; step++) {
      const t = step / 8, u = 1 - t;
      path.push([u * u * ax + 2 * u * t * x + t * t * bx, u * u * ay + 2 * u * t * y + t * t * by]);
    }
  });
  return spread(path);
}
/** The outer edge of overlapping circles, seen from one point inside them all. */
function cloud(circles: readonly (readonly [number, number, number])[], [ox, oy]: [number, number], floor: number) {
  return spread(Array.from({ length: 180 }, (_, index) => {
    const angle = index / 180 * Math.PI * 2 - Math.PI * .75, dx = Math.cos(angle), dy = Math.sin(angle);
    let far = 0;
    for (const [x, y, r] of circles) {
      const along = (x - ox) * dx + (y - oy) * dy, off = (x - ox) ** 2 + (y - oy) ** 2 - along ** 2;
      if (off < r * r) far = Math.max(far, along + Math.sqrt(r * r - off));
    }
    if (dy > 0) far = Math.min(far, (floor - oy) / dy);
    return [ox + dx * far, oy + dy * far] as [number, number];
  }));
}
function spread(path: [number, number][]) {
  const closed = [...path, path[0]!], lengths = closed.slice(1).map(([x, y], index) => Math.hypot(x - closed[index]![0], y - closed[index]![1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let at = 0, walked = 0;
  return "M" + Array.from({ length: samples }, (_, index) => {
    const target = index / samples * total;
    while (at < lengths.length - 1 && walked + lengths[at]! < target) walked += lengths[at++]!;
    const share = lengths[at] ? (target - walked) / lengths[at]! : 0, [x, y] = closed[at]!, [nx, ny] = closed[at + 1]!;
    return `${(x + (nx - x) * share).toFixed(1)} ${(y + (ny - y) * share).toFixed(1)}`;
  }).join("L") + "Z";
}
const sheet = (x: number, y: number, width: number, height: number, round: number, lean = 0) => outline(
  ([[x, y], [x + width, y], [x + width, y + height], [x, y + height]] as const).map(([px, py]) => {
    const cx = x + width / 2, cy = y + height / 2, sin = Math.sin(lean * Math.PI / 180), cos = Math.cos(lean * Math.PI / 180);
    return [cx + (px - cx) * cos - (py - cy) * sin, cy + (px - cx) * sin + (py - cy) * cos] as const;
  }), round);

// Every scene is the same set of shapes in another pose, so switching scenes moves one drawing instead of swapping two.
const poses: Record<EmptyStatesArt, Pose> = {
  // A search over a list that came up empty.
  "no-results": {
    back: sheet(62, 14, 112, 116, 14, -7), front: sheet(58, 20, 120, 120, 14),
    parts: [
      [68, 30, 100, 18, 8, 1],
      [70, 60, 12, 12, 6, 1], [90, 60, 46, 5, 2.5, 1], [90, 68, 28, 4, 2, .6], [150, 61, 16, 9, 4.5, .7],
      [70, 84, 12, 12, 6, 1], [90, 84, 34, 5, 2.5, 1], [90, 92, 44, 4, 2, .6], [150, 85, 16, 9, 4.5, .7],
      [70, 108, 12, 12, 6, 1], [90, 108, 40, 5, 2.5, 1], [90, 116, 24, 4, 2, .6], [150, 109, 16, 9, 4.5, .7]
    ],
    lens: [172, 100, 25], arm: [190.5, 118.5, 206, 134, 1], wire: "M120 80L120 80L120 80", mark: "M164.5 92.5l15 15M179.5 92.5l-15 15"
  },
  // A device that lost its line to the cloud.
  offline: {
    back: cloud([[88, 48, 24], [116, 36, 30], [148, 46, 24], [120, 52, 24]], [118, 48], 68), front: sheet(82, 102, 76, 46, 10),
    parts: [
      [90, 110, 60, 8, 4, 1],
      [92, 124, 6, 6, 3, 1], [103, 124, 26, 4, 2, 1], [103, 124, 10, 4, 2, 0], [140, 124, 10, 6, 3, .7],
      [92, 136, 6, 6, 3, 1], [103, 137, 18, 4, 2, 1], [103, 137, 10, 4, 2, 0], [140, 136, 10, 6, 3, .7],
      [96, 46, 8, 8, 4, .8], [110, 44, 30, 5, 2.5, .8], [110, 53, 18, 4, 2, .5], [150, 47, 8, 6, 3, 0]
    ],
    lens: [120, 85, 15], arm: [120, 85, 120, 85, 0], wire: "M120 70L120 85L120 101", mark: "M114 79l12 12M126 79l-12 12"
  },
  // The last message read, and an inbox with nothing left in it.
  "caught-up": {
    back: sheet(76, 14, 88, 70, 12), front: outline([[52, 74], [88, 74], [98, 90], [142, 90], [152, 74], [188, 74], [188, 142], [52, 142]], 9),
    parts: [
      [84, 46, 72, 18, 8, 1],
      [86, 24, 12, 12, 6, 1], [105, 24, 40, 5, 2.5, 1], [105, 32, 26, 4, 2, .6], [146, 24, 8, 5, 2.5, .7],
      [90, 52, 6, 6, 3, 1], [102, 52, 34, 5, 2.5, 1], [102, 52, 20, 4, 2, 0], [142, 52, 8, 5, 2.5, .7],
      [64, 128, 5, 5, 2.5, .7], [74, 128, 20, 4, 2, .7], [74, 128, 12, 4, 2, 0], [164, 127, 14, 6, 3, .7]
    ],
    lens: [120, 114, 17], arm: [120, 114, 120, 114, 0], wire: "M120 114L120 114L120 114", mark: "M112.5 114.5l5.5 5.5 10-11.5"
  },
  // A map whose pin does not know where it is.
  "not-found": {
    back: sheet(66, 12, 108, 96, 12, 5),
    front: outline([[46, 46], [94, 32], [146, 46], [194, 32], [194, 128], [146, 142], [94, 128], [46, 142]], 7),
    parts: [
      [93.3, 33, 1.4, 94, .7, 1],
      [58, 116, 8, 8, 4, 1], [56, 60, 26, 5, 2.5, .8], [56, 69, 16, 4, 2, .5], [172, 50, 12, 12, 4, .7],
      [106, 58, 14, 14, 4, .7], [104, 116, 24, 5, 2.5, .8], [104, 108, 14, 4, 2, .5], [156, 118, 26, 5, 2.5, .7],
      [84, 100, 5, 5, 2.5, .7], [145.3, 47, 1.4, 94, .7, 1], [156, 110, 14, 4, 2, .5], [60, 84, 14, 10, 4, .7]
    ],
    lens: [142, 74, 21], arm: [142, 95, 142, 112, 1], wire: "M66 118L102 90L142 112",
    mark: "M135.5 69.5a6.5 6.5 0 1 1 9.7 5.7c-2.2 1.3-3.2 2.3-3.2 4.3M142 84.5v.1"
  }
};
const settledMark = ([x, y]: Pose["lens"]) => `M${x - 7.5} ${y + .5}l5.5 5.5 10-11.5`;
const drift = { stiffness: 90, damping: 18, mass: .8 };

/** One plane of the drawing. Nearer planes follow the pointer further. */
function Plane({ depth, x, y, children }: { depth: number; x: MotionValue<number>; y: MotionValue<number>; children: ReactNode }) {
  const left = useTransform(x, value => value * depth), top = useTransform(y, value => value * depth * .7);
  return <motion.g style={{ x: left, y: top }}>{children}</motion.g>;
}

/** The drawing on its own, for a host that lays out its own copy. It leans toward a mouse anywhere in its parent. */
export function EmptyStatesIllustration({ art, resolved = false, busy = false }: {
  art: EmptyStatesArt; resolved?: boolean; busy?: boolean;
}) {
  const reduced = useReducedMotion();
  const svg = useRef<SVGSVGElement>(null);
  const x = useSpring(useMotionValue(0), drift), y = useSpring(useMotionValue(0), drift);
  useEffect(() => {
    const zone = svg.current?.parentElement;
    if (!zone || reduced) return;
    const lean = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const area = zone.getBoundingClientRect();
      x.set((event.clientX - area.left) / area.width * 2 - 1);
      y.set((event.clientY - area.top) / area.height * 2 - 1);
    };
    const rest = () => { x.set(0); y.set(0); };
    zone.addEventListener("pointermove", lean);
    zone.addEventListener("pointerleave", rest);
    return () => { zone.removeEventListener("pointermove", lean); zone.removeEventListener("pointerleave", rest); rest(); };
  }, [reduced, x, y]);

  const pose = poses[art];
  const [cx0, cy0, r] = pose.lens;
  const [x1, y1, x2, y2, armOpacity] = pose.arm;
  const move = reduced ? { duration: 0 } : springs.settle;
  const mark = resolved ? settledMark(pose.lens) : pose.mark;
  return (
    <svg ref={svg} className={css.art} viewBox="0 0 240 156" aria-hidden="true" data-art={art} data-resolved={resolved || undefined}>
      <Plane depth={-1.5} x={x} y={y}><motion.path className={css.back} initial={false} animate={{ d: pose.back }} transition={move} /></Plane>
      <Plane depth={1} x={x} y={y}><motion.path className={css.front} initial={false} animate={{ d: pose.front }} transition={move} /></Plane>
      <Plane depth={1.6} x={x} y={y}>
        {pose.parts.map(([attrX, attrY, width, height, rx, opacity], index) => (
          <motion.rect key={index} className={index === 0 ? css.field : index % 4 === 1 ? css.dot : css.bar} initial={false}
            animate={{ attrX, attrY, width, height, rx, opacity }} transition={reduced ? move : { ...springs.settle, delay: index * .012 }} />
        ))}
        <motion.path className={css.wire} initial={false} animate={{ d: pose.wire }} transition={move} />
      </Plane>
      <Plane depth={4} x={x} y={y}>
        <motion.line className={css.arm} initial={false} animate={{ x1, y1, x2, y2, opacity: armOpacity }} transition={move} />
        <motion.circle className={css.lens} initial={false} animate={{ cx: cx0, cy: cy0, r }} transition={move} />
        {busy
          ? <circle className={css.busy} cx={cx0} cy={cy0} r={r - 6} pathLength={100} />
          : <motion.path key={mark} className={css.mark} d={mark}
              initial={reduced ? { opacity: 0 } : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: reduced ? 0 : .28, delay: reduced ? 0 : .12, ease: [.22, 1, .36, 1] }} />}
      </Plane>
    </svg>
  );
}

type Phase = "idle" | "pending" | "resolved" | "failed";

export function EmptyStates({
  scenes = emptyStatesScenes, value, defaultValue, onChange, onAction, flush = false, label = "Empty state", className
}: EmptyStatesProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const [current, setCurrent] = useControllable(value, defaultValue ?? scenes[0]?.id ?? "", onChange);
  const [progress, setProgress] = useState<{ id: string; phase: Phase }>({ id: "", phase: "idle" });
  const run = useRef(0);
  const roving = useRoving({ selector: '[role="tab"]', orientation: "horizontal" });
  useEffect(() => () => { run.current += 1; }, []);

  const scene = scenes.find(item => item.id === current) ?? scenes[0];
  if (!scene) return null;
  // Progress belongs to one scene, so moving to another always starts it clean.
  const phase = progress.id === scene.id ? progress.phase : "idle";
  const settled = phase === "resolved" && scene.resolved;
  const copy = settled || scene;
  const description = phase === "pending" ? scene.pending ?? copy.description
    : phase === "failed" ? scene.failed ?? "That did not work. Try again." : copy.description;

  function choose(id: string) {
    if (id === scene?.id) return;
    run.current += 1;
    setProgress({ id, phase: "idle" });
    setCurrent(id);
  }

  async function act() {
    if (!scene || phase === "pending") return;
    const token = ++run.current;
    const id = scene.id;
    try {
      const work = onAction?.(id, !!settled);
      if (work) {
        setProgress({ id, phase: "pending" });
        await work;
      }
      if (token === run.current) setProgress({ id, phase: settled || !scene.resolved ? "idle" : "resolved" });
    } catch {
      if (token === run.current) setProgress({ id, phase: "failed" });
    }
  }

  const tabbed = scenes.length > 1;
  return (
    <section className={cx(css.root, flush && css.flush, className)} aria-label={tabbed ? label : scene.title}>
      {tabbed && (
        <div className={css.tabs} role="tablist" aria-label={label} onKeyDown={roving}>
          {scenes.map(item => {
            const selected = item.id === scene.id;
            return (
              <button key={item.id} type="button" role="tab" id={`${uid}-${item.id}`} className={css.tab}
                aria-selected={selected} aria-controls={`${uid}-panel`} tabIndex={selected ? 0 : -1}
                onFocus={() => choose(item.id)} onClick={() => choose(item.id)}>
                {selected && <motion.span className={css.highlight} layoutId={`${uid}-highlight`}
                  layoutDependency={current} style={{ borderRadius: 10 }}
                  transition={reduced ? { duration: 0 } : springs.move} />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className={css.panel} id={`${uid}-panel`} {...(tabbed && { role: "tabpanel", "aria-labelledby": `${uid}-${scene.id}` })}>
        <EmptyStatesIllustration art={scene.art} resolved={!!settled} busy={phase === "pending"} />
        <StatePanel icon={null} size="sm" className={css.copy} title={copy.title}
          description={<span key={description} className={css.line}>{description}</span>}
          actions={copy.action && (
            <Button size="sm" variant={settled ? "secondary" : "primary"} loading={phase === "pending"} onClick={act}>
              {copy.action}
            </Button>
          )} />
      </div>
    </section>
  );
}

export default EmptyStates;
