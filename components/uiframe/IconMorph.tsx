/* UIFrame. MIT licence. */
"use client";

import { useId, type SVGProps } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, springs, useReducedMotion } from "./core";
import css from "./IconMorph.module.css";

export type IconMorphName = "menu" | "play" | "plus" | "copy" | "theme" | "chevron" | "bell" | "heart";

export type IconMorphProps = Omit<SVGProps<SVGSVGElement>, "ref" | "children" | "name"> & {
  name: IconMorphName;
  /** The second face: close, pause, check, moon, turned, bell on, liked. */
  active?: boolean;
  size?: number;
  strokeWidth?: number;
  /** Degrees the chevron turns: 180 flips it, 90 suits a tree or accordion row that rests pointing right. */
  turn?: number;
  /** Where the chevron points at rest. */
  pointing?: "down" | "right";
};

type FaceProps = { on: boolean; turn: number; rest: number; move: object; calm: boolean };

const rays = Array.from({ length: 8 }, (_, step) => {
  const angle = step * Math.PI / 4, x = Math.cos(angle), y = Math.sin(angle);
  const at = (length: number) => ({ x: +(12 + x * length).toFixed(3), y: +(12 + y * length).toFixed(3) });
  return { from: at(7.2), to: at(9.2), spark: [at(10.6), at(12.6)] };
});

const heart = "M12 20.2C7.3 17 3.4 13.6 3.4 9.4A4.7 4.7 0 0 1 8.1 4.6C9.7 4.6 11.1 5.4 12 6.7C12.9 5.4 14.3 4.6 15.9 4.6A4.7 4.7 0 0 1 20.6 9.4C20.6 13.6 16.7 17 12 20.2Z";

const faces: Record<IconMorphName, (props: FaceProps) => React.ReactNode> = {
  menu: ({ on, move }) => (
    <>
      <motion.line initial={false} transition={move} animate={on ? { x1: 6, y1: 6, x2: 18, y2: 18 } : { x1: 4, y1: 7, x2: 20, y2: 7 }} />
      <motion.line initial={false} transition={move} x1={4} x2={20} y1={12} y2={12} animate={{ scaleX: on ? 0 : 1, opacity: on ? 0 : 1 }} />
      <motion.line initial={false} transition={move} animate={on ? { x1: 6, y1: 18, x2: 18, y2: 6 } : { x1: 4, y1: 17, x2: 20, y2: 17 }} />
    </>
  ),
  // The triangle is two halves that meet at a seam, so each can straighten into a bar.
  play: ({ on, move }) => (
    <g fill="currentColor">
      <motion.path initial={false} transition={move} animate={{ d: on ? "M7 6L9.5 6L9.5 18L7 18Z" : "M7.5 5.5L13 8.75L13 15.25L7.5 18.5Z" }} />
      <motion.path initial={false} transition={move} animate={{ d: on ? "M14.5 6L17 6L17 18L14.5 18Z" : "M13 8.75L18.5 12L18.5 12L13 15.25Z" }} />
    </g>
  ),
  plus: ({ on, move }) => (
    <>
      <motion.line initial={false} transition={move} animate={on ? { x1: 5, y1: 12.6, x2: 9.8, y2: 17.4 } : { x1: 5, y1: 12, x2: 19, y2: 12 }} />
      <motion.line initial={false} transition={move} animate={on ? { x1: 19, y1: 7, x2: 9.8, y2: 17.4 } : { x1: 12, y1: 5, x2: 12, y2: 19 }} />
    </>
  ),
  copy: ({ on, move, calm }) => (
    <>
      <motion.g initial={false} transition={calm ? move : { duration: on ? .12 : .2 }} animate={{ opacity: on ? 0 : 1, scale: on ? .82 : 1 }}>
        <rect x={8.5} y={8.5} width={12} height={12} rx={3} />
        <path d="M15.5 5.6A3 3 0 0 0 12.6 3.5H6.5A3 3 0 0 0 3.5 6.5V12.6A3 3 0 0 0 5.6 15.5" />
      </motion.g>
      <motion.path
        d="M5 12.6L9.8 17.4L19 7" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={calm ? move : { duration: on ? .26 : .08, ease: [.22, 1, .36, 1], opacity: { duration: .05 } }}
      />
    </>
  ),
  theme: Theme,
  chevron: ({ on, move, turn, rest }) => (
    <motion.path d="M6 9.2L12 15L18 9.2" initial={false} transition={move} animate={{ rotate: rest + (on ? turn : 0) }} style={{ originX: "50%", originY: "50%" }} />
  ),
  bell: Bell,
  heart: ({ on, move, calm }) => (
    <>
      <motion.path
        d={heart} fill="currentColor" initial={false}
        animate={{ fillOpacity: on ? 1 : 0, scale: on && !calm ? [1, .84, 1.08, 1] : 1 }}
        transition={calm ? move : { duration: on ? .42 : .16, ease: "easeOut" }}
      />
      <AnimatePresence initial={false}>
        {on && !calm && (
          <motion.circle
            key="ring" cx={12} cy={12} strokeWidth={1} initial={{ r: 5, opacity: 0 }} animate={{ r: [5, 11.5, 13], opacity: [0, .5, 0] }}
            exit={{ opacity: 0, transition: { duration: 0 } }} transition={{ duration: .46, ease: "easeOut" }}
          />
        )}
        {on && !calm && rays.map(({ spark: [near, far] }, step) => (
          <motion.line
            key={step} initial={{ x1: near.x, y1: near.y, x2: near.x, y2: near.y, opacity: 0 }}
            animate={{ x1: [near.x, near.x, far.x], y1: [near.y, near.y, far.y], x2: [near.x, far.x, far.x], y2: [near.y, far.y, far.y], opacity: [0, 1, 0] }}
            exit={{ opacity: 0, transition: { duration: 0 } }} transition={{ duration: .5, delay: .1, ease: "easeOut" }}
          />
        ))}
      </AnimatePresence>
    </>
  )
};

/** The disc grows while a shadow slides across it and the rays draw in. */
function Theme({ on, move }: FaceProps) {
  const mask = useId();
  return (
    <>
      <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={24} height={24}>
        <rect width={24} height={24} className={css.show} />
        <motion.circle className={css.hide} r={7} initial={false} transition={move} animate={on ? { cx: 16.6, cy: 7.8 } : { cx: 27, cy: -3 }} />
      </mask>
      <motion.circle cx={12} cy={12} fill="currentColor" stroke="none" mask={`url(#${mask})`} initial={false} transition={move} animate={{ r: on ? 8.4 : 4.4 }} />
      {rays.map(({ from, to }, step) => (
        <motion.line key={step} x1={from.x} y1={from.y} initial={false} transition={move} animate={{ x2: on ? from.x : to.x, y2: on ? from.y : to.y, opacity: on ? 0 : 1 }} />
      ))}
    </>
  );
}

/** Turning on rings the bell once. Off is struck through, with a gap so the line reads against the bell. */
function Bell({ on, move, calm }: FaceProps) {
  const mask = useId();
  return (
    <>
      <mask id={mask} maskUnits="userSpaceOnUse" x={0} y={0} width={24} height={24}>
        <rect width={24} height={24} className={css.show} />
        <motion.line
          className={css.cut} x1={4} y1={4} strokeWidth={5.4} initial={false} transition={move}
          animate={on ? { x2: 4, y2: 4, opacity: 0 } : { x2: 20, y2: 20, opacity: 1 }}
        />
      </mask>
      <g mask={`url(#${mask})`}>
        <motion.g
          initial={false} style={{ originX: "50%", originY: "0%" }}
          animate={{ rotate: on && !calm ? [0, 13, -11, 7, -4, 0] : 0 }} transition={calm ? move : { duration: on ? .7 : .1, ease: "easeInOut" }}
        >
          <path d="M6 16.8V10.4A6 6 0 0 1 18 10.4V16.8M4.4 16.8H19.6" />
          <motion.path
            d="M10 20A2.1 2.1 0 0 0 14 20" initial={false}
            animate={{ x: on && !calm ? [0, -1.6, 1.4, -.8, 0] : 0 }} transition={calm ? move : { duration: on ? .75 : .1, ease: "easeInOut" }}
          />
        </motion.g>
      </g>
      <motion.line x1={4} y1={4} initial={false} transition={move} animate={on ? { x2: 4, y2: 4, opacity: 0 } : { x2: 20, y2: 20, opacity: 1 }} />
    </>
  );
}

/** A two-state icon that changes shape instead of swapping. Put it in a button that carries the name and the state. */
export function IconMorph({ name, active = false, size = 16, strokeWidth = 1.6, turn = 180, pointing = "down", className, ...rest }: IconMorphProps) {
  const calm = useReducedMotion() ?? false;
  const Face = faces[name];
  return (
    <svg
      {...rest} className={cx(css.icon, className)} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      data-name={name} data-active={active || undefined}
    >
      <Face on={active} turn={turn} rest={pointing === "right" ? -90 : 0} calm={calm} move={calm ? { duration: 0 } : springs.move} />
    </svg>
  );
}

export default IconMorph;
