/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type FocusEvent, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { cx, Portal, springs, useAnchored, useDismiss, type Align, type Side, useReducedMotion } from "./core";
import { PopoverTrigger } from "./PopoverTrigger";
import css from "./HoverCard.module.css";

export type HoverCardProps = {
  /** The link or button being previewed. */
  children: ReactElement;
  /** Read-only preview. Actions belong behind the trigger itself. `HoverCardProfile` covers people. */
  content: ReactNode;
  side?: Side;
  align?: Align;
  openDelay?: number;
  /** Grace after the pointer leaves, so it can travel into the card. */
  closeDelay?: number;
  className?: string;
};

// One card at a time. While one is open, or just closed, the next opens almost at once.
let closeCurrent: (() => void) | null = null, lastSeen = -Infinity;

type CardProps = {
  id: string; anchor: RefObject<HTMLElement | null>; side: Side; align: Align; quick: boolean; className?: string;
  onClose: () => void; onEnter: () => void; onLeave: () => void; children: ReactNode;
};

function Card({ id, anchor, side, align, quick, className, onClose, onEnter, onLeave, children }: CardProps) {
  const frame = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  const calm = useReducedMotion();
  const place = useAnchored(anchor, frame, true, { side, align, gap: 8, margin: 12 });
  useDismiss(present, onClose, [frame, anchor]);
  const { transformOrigin, ...position } = place.style;
  const from = quick || calm ? { opacity: 0 } : { opacity: 0, scale: .96, x: side === "left" ? 4 : side === "right" ? -4 : 0, y: side === "top" ? 4 : side === "bottom" ? -4 : 0 };
  return (
    <div
      ref={frame} id={id} role="tooltip" className={css.frame} data-side={place.side}
      style={{ ...position, pointerEvents: present ? undefined : "none" }}
      onPointerEnter={onEnter} onPointerLeave={onLeave}
    >
      <motion.div
        className={cx(css.card, className)} style={{ transformOrigin }}
        initial={from} animate={{ opacity: 1, scale: 1, x: 0, y: 0 }} exit={{ opacity: 0, transition: { duration: calm ? 0 : .12 } }}
        transition={calm ? { duration: 0 } : { ...springs.snap, opacity: { duration: .14 } }}
      >{children}</motion.div>
    </div>
  );
}

/** A preview of a person, record or link on hover or keyboard focus. The click stays free for the trigger's own job. */
export function HoverCard({ children, content, side = "bottom", align = "start", openDelay = 450, closeDelay = 140, className }: HoverCardProps) {
  const anchor = useRef<HTMLElement>(null);
  const [state, setState] = useState({ open: false, quick: false });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const touch = useRef(false);
  const focused = useRef(false);
  const id = useId();

  const [close] = useState(() => () => {
    clearTimeout(timer.current);
    if (closeCurrent === close) { closeCurrent = null; lastSeen = performance.now(); }
    setState(old => old.open ? { ...old, open: false } : old);
  });
  useEffect(() => close, [close]);

  function show(wait: number) {
    clearTimeout(timer.current);
    if (state.open) return;
    const quick = closeCurrent !== null || performance.now() - lastSeen < 300;
    // Even then a short pause, so crossing a neighbour on the way into an open card does not steal it.
    timer.current = setTimeout(() => {
      if (closeCurrent !== close) closeCurrent?.();
      closeCurrent = close;
      setState({ open: true, quick });
    }, quick ? Math.min(wait, 80) : wait);
  }
  function leave() {
    clearTimeout(timer.current);
    if (!focused.current) timer.current = setTimeout(close, closeDelay);
  }

  return (
    <>
      <PopoverTrigger
        ref={anchor} aria-describedby={state.open ? id : undefined}
        onPointerEnter={(event: PointerEvent) => { if (event.pointerType !== "touch") show(openDelay); }}
        onPointerLeave={(event: PointerEvent) => { if (event.pointerType !== "touch") leave(); }}
        onPointerDown={(event: PointerEvent) => { touch.current = event.pointerType === "touch"; }}
        onClick={(event: MouseEvent<HTMLElement>) => {
          // A tap has no hover, so it opens the card on buttons. Links keep navigating.
          const link = event.currentTarget.matches("a[href]");
          if (touch.current && !link) { if (state.open) close(); else show(0); }
          // Enter or Space on a button brings the card back, for example after Escape. Such a click has no pointer detail.
          else if (event.detail === 0 && !link) { focused.current = event.currentTarget === document.activeElement; show(0); }
          else close();
          touch.current = false;
        }}
        onFocus={(event: FocusEvent<HTMLElement>) => { if (event.currentTarget.matches(":focus-visible")) { focused.current = true; show(0); } }}
        onBlur={() => { focused.current = false; leave(); }}
      >{children}</PopoverTrigger>
      <Portal>
        <AnimatePresence>
          {state.open && (
            <Card
              key="card" id={id} anchor={anchor} side={side} align={align} quick={state.quick} className={className}
              onClose={close} onEnter={() => clearTimeout(timer.current)} onLeave={leave}
            >{content}</Card>
          )}
        </AnimatePresence>
      </Portal>
    </>
  );
}

export type HoverCardProfileProps = {
  name: string;
  role?: ReactNode;
  /** Image element or icon. Initials stand in when it is missing. */
  avatar?: ReactNode;
  bio?: ReactNode;
  stats?: readonly { label: string; value: ReactNode }[];
  /** Quiet last line, such as a place and local time. */
  meta?: ReactNode;
};

/** Ready-made content for previewing a person. */
export function HoverCardProfile({ name, role, avatar, bio, stats, meta }: HoverCardProfileProps) {
  const initials = name.split(/\s+/).map(part => part[0]).filter((_, index, all) => index === 0 || index === all.length - 1).join("").toUpperCase();
  return (
    <div className={css.profile}>
      <div className={css.who}>
        <span className={css.avatar} aria-hidden="true">{avatar ?? initials}</span>
        <span className={css.lines}>
          <span className={css.name}>{name}</span>
          {role && <span className={css.role}>{role}</span>}
        </span>
      </div>
      {bio && <p className={css.bio}>{bio}</p>}
      {stats && stats.length > 0 && (
        <dl className={css.stats}>{stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl>
      )}
      {meta && <div className={css.meta}>{meta}</div>}
    </div>
  );
}

export default HoverCard;
