/* UIFrame. MIT licence. */
"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { cx, VisuallyHidden, useReducedMotion } from "./core";
import css from "./Skeleton.module.css";

export type SkeletonProps = {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  circle?: boolean;
  /** Place in the pulse wave: each step starts a beat later, so a group of blocks reads as one movement. */
  order?: number;
  /** Draws a ready-made text placeholder with this many lines instead of one block. */
  lines?: number;
  /** Adds a round avatar before the lines. Three lines unless `lines` says otherwise. */
  avatar?: boolean;
  /** Read to screen readers while loading. The ready-made placeholder says "Loading content" by default;
   *  a single block stays silent unless you give it a label. */
  label?: string;
  /** The real content. The placeholder crossfades into it, and the height follows, when `loading` turns false. */
  children?: ReactNode;
  /** Only used with children. Default true. */
  loading?: boolean;
  /** Your own arrangement of blocks to show while loading, in place of the ready-made one. */
  placeholder?: ReactNode;
  className?: string;
  style?: CSSProperties;
};
export type SkeletonTextProps = { lines?: number };

const beat = (order?: number) => order ? { "--order": order } as CSSProperties : undefined;

/** Glides the outer element to the height of the inner one whenever a render changes it. Resizes pass through as they are. */
function useHeightGlide() {
  const frame = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const rest = useRef<number | null>(null);
  const glide = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const box = frame.current, inner = flow.current;
    if (!box || !inner) return;
    const to = inner.offsetHeight, before = rest.current;
    if (before === to) return;
    const from = glide.current?.playState === "running" ? box.offsetHeight : before;
    rest.current = to;
    glide.current?.cancel();
    if (from === null || !box.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    glide.current = box.animate(
      [{ height: from + "px", overflow: "clip" }, { height: to + "px", overflow: "clip" }],
      { duration: 280, easing: "cubic-bezier(.22, 1, .36, 1)" }
    );
  });
  useEffect(() => {
    const inner = flow.current;
    if (!inner || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => { rest.current = inner.offsetHeight; });
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);
  return { frame, flow };
}

/** One side of the crossfade. While it leaves it can no longer be reached or read. */
function Layer({ children }: { children: ReactNode }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  return (
    <motion.div className={css.layer} inert={!present} aria-hidden={present ? undefined : true}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: reduced ? 0 : .14 } }}
      transition={{ duration: reduced ? 0 : .2, ease: [.16, 1, .3, 1] }}>
      {children}
    </motion.div>
  );
}

function Reveal({ loading, label, placeholder, children, className, style }: {
  loading: boolean; label: string; placeholder: ReactNode; children: ReactNode; className?: string; style?: CSSProperties;
}) {
  const { frame, flow } = useHeightGlide();
  return (
    <div ref={frame} className={cx(css.frame, className)} style={style}>
      <div ref={flow} className={css.flow} aria-busy={loading || undefined}>
        <AnimatePresence mode="popLayout" initial={false}>
          {loading
            ? <Layer key="placeholder"><div aria-hidden="true">{placeholder}</div></Layer>
            : <Layer key="content">{children}</Layer>}
        </AnimatePresence>
      </div>
      {/* Outside the busy part, because busy regions hold their announcements back. */}
      <VisuallyHidden role="status">{loading ? label : ""}</VisuallyHidden>
    </div>
  );
}

export function Skeleton({
  width, height, radius, circle = false, order, lines, avatar = false, label, children, loading = true, placeholder, className, style
}: SkeletonProps) {
  const reveals = children !== undefined;
  // A circle needs only one side; the other follows it.
  const size = circle ? { width: width ?? height ?? 32, height: height ?? width ?? 32 } : { width, height };
  const shaped = circle || width !== undefined || height !== undefined;

  if (!reveals && !avatar && lines === undefined) {
    const block = (
      <span aria-hidden="true" className={cx(css.block, className)}
        style={{ ...size, ...beat(order), borderRadius: circle ? "50%" : radius, ...style }} />
    );
    return label ? <>{block}<VisuallyHidden role="status">{label}</VisuallyHidden></> : block;
  }

  const count = Math.max(1, Math.floor(lines ?? 3));
  const arrangement = placeholder ?? (shaped && !avatar && lines === undefined
    ? <Skeleton width={width} height={height} radius={radius} circle={circle} order={order} />
    : (
      <span className={css.preset}>
        {avatar && <Skeleton circle width={38} order={order} />}
        <span className={css.lines}>
          {Array.from({ length: count }, (_, index) => (
            <Skeleton key={index} order={(order ?? 0) + index + (avatar ? 1 : 0)} height={index === 0 && count > 1 ? 16 : 12}
              width={count === 1 ? "100%" : index === 0 ? "48%" : index === count - 1 ? "72%" : "100%"} />
          ))}
        </span>
      </span>
    ));
  const spoken = label ?? "Loading content";
  if (reveals) {
    return <Reveal loading={loading} label={spoken} placeholder={arrangement} className={className} style={style}>{children}</Reveal>;
  }
  return (
    <div className={cx(css.frame, className)} style={style}>
      <div aria-hidden="true">{arrangement}</div>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
    </div>
  );
}

export function SkeletonText({ lines = 3 }: SkeletonTextProps) {
  return (
    <span className={css.text} aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} order={index} width={lines > 1 && index === lines - 1 ? "64%" : "100%"} />
      ))}
    </span>
  );
}

export default Skeleton;
