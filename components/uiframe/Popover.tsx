/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { cx, Portal, springs, tabStops, useAnchored, useControllable, useDismiss, type Align, type Side, useReducedMotion } from "./core";
import { PopoverTrigger } from "./PopoverTrigger";
import css from "./Popover.module.css";

export type PopoverProps = {
  /** The control that opens the panel. It receives the click handler, the ref and the ARIA state. */
  trigger?: ReactElement;
  /** Places the panel next to another element when there is no `trigger`. */
  anchor?: RefObject<HTMLElement | null>;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown at the top of the panel and used as its accessible name. */
  title?: ReactNode;
  description?: ReactNode;
  /** Accessible name when there is no visible title. */
  label?: string;
  side?: Side;
  align?: Align;
  gap?: number;
  /** Makes the panel exactly as wide as its trigger. */
  matchWidth?: boolean;
  /** Removes the inner padding, for lists and other content that reaches the edge. */
  flush?: boolean;
  /** Content, or a function that receives `close`. */
  children?: ReactNode | ((close: () => void) => ReactNode);
  className?: string;
};

type PanelProps = Omit<PopoverProps, "trigger" | "open" | "defaultOpen" | "onOpenChange" | "anchor"> & {
  id: string;
  anchor: RefObject<HTMLElement | null>;
  onClose: () => void;
};

const nudge = (side: Side) => ({ x: side === "left" ? 4 : side === "right" ? -4 : 0, y: side === "top" ? 4 : side === "bottom" ? -4 : 0 });

function Panel({
  id, anchor, onClose, title, description, label, side = "bottom", align = "start", gap, matchWidth, flush, children, className
}: PanelProps) {
  const frame = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  const calm = useReducedMotion();
  const place = useAnchored(anchor, frame, true, { side, align, gap, matchWidth });
  const placed = place.style.visibility !== "hidden";
  useDismiss(present, onClose, [frame, anchor]);

  // Focus moves in once the panel has its place (a hidden element cannot take focus) and returns to the opener on close.
  useEffect(() => {
    const root = frame.current;
    if (!placed || !present || !root) return;
    if (!root.contains(document.activeElement)) {
      (root.querySelector<HTMLElement>("[data-autofocus]") ?? tabStops(root)[0] ?? root).focus({ preventScroll: true });
    }
    return () => { if (root.contains(document.activeElement)) anchor.current?.focus({ preventScroll: true }); };
  }, [placed, present, anchor]);

  // The panel sits at the end of the document, so Tab past either edge continues from the trigger instead.
  function key(event: KeyboardEvent) {
    if (event.key !== "Tab" || !frame.current) return;
    event.stopPropagation();
    const stops = tabStops(frame.current), current = document.activeElement;
    const leaving = event.shiftKey ? !stops.length || current === stops[0] || current === frame.current : !stops.length || current === stops[stops.length - 1];
    if (!leaving) return;
    if (event.shiftKey) event.preventDefault();
    anchor.current?.focus({ preventScroll: true });
    onClose();
  }

  const from = calm ? { opacity: 0 } : { opacity: 0, scale: .97, ...nudge(place.side) };
  const { transformOrigin, ...position } = place.style;
  return (
    <div
      ref={frame} id={id} role="dialog" tabIndex={-1} className={css.frame} style={position} data-side={place.side}
      data-popover=""
      aria-label={title ? undefined : label} aria-labelledby={title ? id + "-title" : undefined}
      aria-describedby={description ? id + "-text" : undefined}
      inert={!present} onKeyDown={key}
    >
      <motion.div
        className={cx(css.panel, flush && css.flush, matchWidth && css.matched, className)} style={{ transformOrigin }}
        initial={from} animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
        exit={{ ...from, transition: { duration: calm ? 0 : .12 } }}
        transition={calm ? { duration: 0 } : { ...springs.snap, opacity: { duration: .14 } }}
      >
        {(title || description) && (
          <div className={css.head}>
            {title && <div id={id + "-title"} className={css.title}>{title}</div>}
            {description && <div id={id + "-text"} className={css.text}>{description}</div>}
          </div>
        )}
        {typeof children === "function" ? children(onClose) : children}
      </motion.div>
    </div>
  );
}

/** A small panel anchored to its trigger, for settings, filters and short forms that do not block the page. */
export function Popover({ trigger, anchor, open, defaultOpen = false, onOpenChange, ...panel }: PopoverProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const own = useRef<HTMLElement>(null);
  const id = useId();
  return (
    <>
      {trigger && (
        <PopoverTrigger
          ref={own} aria-haspopup="dialog" aria-expanded={shown} aria-controls={shown ? id : undefined}
          onClick={() => setShown(!shown)}
        >{trigger}</PopoverTrigger>
      )}
      <Portal>
        <AnimatePresence>
          {shown && <Panel key="panel" {...panel} id={id} anchor={anchor ?? own} onClose={() => setShown(false)} />}
        </AnimatePresence>
      </Portal>
    </>
  );
}

export default Popover;
