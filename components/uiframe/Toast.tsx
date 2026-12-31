/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { Portal, VisuallyHidden, cx, springs, useControllable, useReducedMotion } from "./core";
import { ToastCard, toastCardToneNames, useToastTimer, type ToastCardTone } from "./ToastCard";
import css from "./Toast.module.css";

export type ToastPosition = "bottom-left" | "bottom-center" | "bottom-right";
export type ToastProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  tone?: ToastCardTone;
  action?: { label: string; onPress: () => void };
  /** Milliseconds on screen. Hover, focus, dragging and a hidden tab pause it; 0 keeps the toast until dismissed. */
  duration?: number;
  position?: ToastPosition;
  /** Renders in place, inside the nearest layout, instead of at the edge of the window. */
  inline?: boolean;
  className?: string;
};

type FloatProps = Omit<ToastProps, "open" | "defaultOpen" | "onOpenChange" | "position" | "inline"> & {
  onClose: () => void;
};

function Floating({ title, description, tone = "success", action, duration = 5000, onClose, className }: FloatProps) {
  const calm = !!useReducedMotion();
  const [held, setHeld] = useState({ hover: false, focus: false, drag: false });
  const [thrown, setThrown] = useState(false);
  const card = useRef<HTMLDivElement>(null), control = useRef<Element | null>(null);
  // An action that is gone once it was pressed (Try again, then Export ready) leaves without a blur. Focus goes on to the dismiss button.
  useEffect(() => {
    if (!control.current || control.current.isConnected) return;
    control.current = null;
    setHeld(now => ({ ...now, focus: false }));
    if (document.activeElement === document.body) [...card.current?.querySelectorAll("button") ?? []].at(-1)?.focus({ preventScroll: true });
  });
  const x = useMotionValue(0);
  const opacity = useTransform(x, [-260, -40, 0, 40, 260], [0, 1, 1, 1, 0]);
  const hold = (part: Partial<typeof held>) => setHeld(now => ({ ...now, ...part }));
  useToastTimer(tone === "loading" ? 0 : duration, held.hover || held.focus || held.drag, onClose, `${tone}|${title}|${description}`);
  return (
    <motion.div
      ref={card}
      className={cx(css.toast, className)}
      layout={calm ? false : "size"}
      style={{ borderRadius: 14, x }}
      drag={calm ? false : "x"} dragSnapToOrigin dragElastic={1} dragConstraints={{ left: 0, right: 0 }}
      onDragStart={() => hold({ drag: true })}
      onDragEnd={(_, info) => {
        hold({ drag: false });
        if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 480) {
          // Leaves from where it was let go, at the speed it was thrown.
          const way = Math.sign(Math.abs(info.velocity.x) > 480 ? info.velocity.x : info.offset.x) || 1;
          setThrown(true);
          animate(x, way * 420, { ...springs.move, velocity: info.velocity.x });
          onClose();
        }
      }}
      onPointerEnter={event => { if (event.pointerType === "mouse") hold({ hover: true }); }}
      onPointerLeave={() => hold({ hover: false })}
      onFocus={event => { control.current = event.target; if (event.target.matches(":focus-visible")) hold({ focus: true }); }}
      onBlur={event => { control.current = null; if (!event.currentTarget.contains(event.relatedTarget)) hold({ focus: false }); }}
      onKeyDown={event => {
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
      }}
      initial={{ opacity: 0, y: calm ? 0 : 16, scale: calm ? 1 : .96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={calm ? { opacity: 0 } : thrown ? { opacity: 0, transition: { duration: .24 } } : { opacity: 0, y: 8, scale: .98 }}
      transition={calm ? { duration: .12 } : { ...springs.move, opacity: { duration: .18 } }}
    >
      <motion.div layout={calm ? false : "position"} style={{ opacity }}>
        <ToastCard tone={tone} title={title} description={description} action={action} onDismiss={onClose} />
      </motion.div>
    </motion.div>
  );
}

/** One confirmation, driven by local state. For a queue raised from anywhere in the app use ToastStack and `toast()`. */
export function Toast({
  open, defaultOpen = false, onOpenChange, position = "bottom-right", inline = false, ...rest
}: ToastProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const opener = useRef<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (shown) opener.current = document.activeElement as HTMLElement | null;
    // Closed from outside, by its own action for one.
    else if (root.current?.contains(document.activeElement) && opener.current?.isConnected) opener.current.focus({ preventScroll: true });
  }, [shown]);
  // A toast that is already up can be raised again from another control, so the way back is whatever focus came from.
  function arrive(event: FocusEvent<HTMLDivElement>) {
    const from = event.relatedTarget;
    if (from instanceof HTMLElement && !event.currentTarget.contains(from)) opener.current = from;
  }
  function close() {
    const inside = root.current?.contains(document.activeElement);
    setShown(false);
    if (inside && opener.current?.isConnected) opener.current.focus({ preventScroll: true });
  }
  const tone = rest.tone ?? "success";
  const urgent = tone === "error";
  const spoken = <>{toastCardToneNames[tone]}: {rest.title} {rest.description}</>;
  // The live regions stay mounted while the toast comes and goes: text added to an existing region is announced reliably.
  const layer = (
    <div ref={root} className={cx(css.layer, inline && css.inline)} data-position={position} onFocus={arrive}>
      <VisuallyHidden role="status">{shown && !urgent ? spoken : null}</VisuallyHidden>
      <VisuallyHidden role="alert">{shown && urgent ? spoken : null}</VisuallyHidden>
      <AnimatePresence>{shown && <Floating key="toast" {...rest} onClose={close} />}</AnimatePresence>
    </div>
  );
  return inline ? layer : <Portal>{layer}</Portal>;
}

export default Toast;
