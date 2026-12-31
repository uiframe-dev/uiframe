/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, type ReactElement, type ReactNode } from "react";
import { animate, motion, useMotionValue, type PanInfo } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { cx, glyph, springs, useControllable, useMediaQuery, type Side, useReducedMotion } from "./core";
import { DialogLayer, DialogText, useDialogLayer } from "./DialogLayer";
import css from "./Drawer.module.css";

/** Content, or a function that receives `close`. */
export type DrawerSlot = ReactNode | ((close: () => void) => ReactNode);

export type DrawerProps = {
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: DrawerSlot;
  /** Action row, pinned to the end of the drawer. */
  footer?: DrawerSlot;
  /** Edge it slides from. Left out: right, or bottom on phones. */
  side?: Side;
  /** Width of a left or right drawer in px. It never covers the whole page. */
  width?: number;
  /** Slides inside this element instead of over the page. Give the element `position: relative` and a height.
   *  Pass the node from state, so the drawer follows once it exists. */
  container?: HTMLElement | null;
  dismissible?: boolean;
  closeLabel?: string;
  className?: string;
};

type SurfaceProps = Omit<DrawerProps, "trigger" | "open" | "defaultOpen" | "onOpenChange"> & { onClose: () => void };

function Surface({
  onClose, title, description, children, footer, side: wanted, width = 440, container, dismissible = true, closeLabel = "Close drawer", className
}: SurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const calm = useReducedMotion();
  const phone = useMediaQuery("(max-width: 640px)");
  const side = wanted ?? (phone ? "bottom" : "right");
  const { layer, surface } = useDialogLayer(ref, onClose, dismissible, !!container);
  const axis = side === "left" || side === "right" ? "x" : "y";
  const sign = side === "right" || side === "bottom" ? 1 : -1;
  const shift = useMotionValue<number | string>(0);
  const grab = useRef<number | null>(null);
  const fill = (slot: DrawerSlot) => typeof slot === "function" ? slot(onClose) : slot;
  const extent = () => (axis === "x" ? ref.current?.offsetWidth : ref.current?.offsetHeight) || 1;

  // The header is the handle: it follows the pointer toward its edge and resists the other way.
  function start(event: PointerEvent) {
    if (calm || !dismissible || (event.target as Element).closest("button, a, input, select, textarea")) return;
    const now = shift.get();
    grab.current = typeof now === "number" ? now : parseFloat(now) / 100 * extent();
    shift.stop();
  }
  function drag(_: PointerEvent, info: PanInfo) {
    if (grab.current === null) return;
    const out = (grab.current + info.offset[axis]) * sign;
    shift.set(sign * (out >= 0 ? out : -Math.sqrt(-out)));
  }
  function release(_: PointerEvent, info: PanInfo) {
    if (grab.current === null) return;
    grab.current = null;
    const out = Number(shift.get()) * sign, speed = info.velocity[axis] * sign;
    if (out > 0 && speed > -100 && (out > extent() / 3 || speed > 500)) onClose();
    else animate(shift, 0, springs.move);
  }

  const away = { [axis]: sign * 100 + "%" };
  return (
    <div className={cx(css.layer, container && css.contained)} data-side={side} {...layer}>
      <motion.div
        className={css.scrim} aria-hidden="true"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : .18 }}
      />
      <motion.div
        key={axis} {...surface} ref={ref} role="dialog" className={cx(css.panel, className)}
        aria-labelledby={id + "-title"} aria-describedby={description ? id + "-text" : undefined}
        style={{ [axis]: shift, width: axis === "x" ? width : undefined }}
        initial={calm ? { opacity: 0 } : away}
        animate={calm ? { opacity: 1 } : { [axis]: 0 }}
        exit={calm ? { opacity: 0 } : { ...away, transition: { duration: .22, ease: [.4, 0, .6, 1] } }}
        transition={calm ? { duration: 0 } : springs.settle}
      >
        <motion.header className={cx(css.head, dismissible && !calm && css.handle)} onPanStart={start} onPan={drag} onPanEnd={release}>
          {side === "bottom" && dismissible && <span className={css.grip} aria-hidden="true" />}
          <h2 id={id + "-title"} className={css.title}><DialogText>{title}</DialogText></h2>
          {description && <p id={id + "-text"} className={css.text}><DialogText>{description}</DialogText></p>}
        </motion.header>
        <div className={css.body}>{fill(children)}</div>
        {footer != null && <footer className={css.foot}>{fill(footer)}</footer>}
        {dismissible && (
          <Button variant="ghost" size="sm" iconOnly className={css.close} aria-label={closeLabel} onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
          </Button>
        )}
      </motion.div>
    </div>
  );
}

/** A modal side panel for looking at or editing one thing while the page behind keeps its place. */
export function Drawer({ trigger, open, defaultOpen = false, onOpenChange, ...surface }: DrawerProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  return (
    <DialogLayer trigger={trigger} open={shown} onOpen={() => setShown(true)} container={surface.container}>
      <Surface key="drawer" {...surface} onClose={() => setShown(false)} />
    </DialogLayer>
  );
}

export default Drawer;
