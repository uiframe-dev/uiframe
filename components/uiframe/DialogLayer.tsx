/* UIFrame. MIT licence. */
"use client";

import { useState, type KeyboardEvent, type MouseEvent, type ReactElement, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Portal, tabStops, useDismiss, useFocusTrap, useScrollLock, useReducedMotion } from "./core";
import { PopoverTrigger } from "./PopoverTrigger";

export type DialogLayerProps = {
  trigger?: ReactElement;
  open: boolean;
  onOpen: () => void;
  /** Renders inside this element instead of at the end of the page. Null while the element is not there yet. */
  container?: HTMLElement | null;
  /** The surface. It calls `useDialogLayer` and animates out before it is removed. */
  children: ReactNode;
};

/** The opener and mounting half shared by Dialog, Drawer and BottomSheet. */
export function DialogLayer({ trigger, open, onOpen, container, children }: DialogLayerProps) {
  const layer = <AnimatePresence>{open && children}</AnimatePresence>;
  return (
    <>
      {trigger && <PopoverTrigger aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}>{trigger}</PopoverTrigger>}
      {container === undefined ? <Portal>{layer}</Portal> : container && createPortal(layer, container)}
    </>
  );
}

/** The behaviour half: focus, scroll lock and dismissal for as long as the surface is present.
 *  Spread `layer` on the element that wraps scrim and surface, `surface` on the dialog element. */
export function useDialogLayer(ref: RefObject<HTMLElement | null>, onClose: () => void, dismissible = true, contained = false) {
  const present = useIsPresent();
  // Opened from a popover, the dialog has to rise to that layer; being later in the document then puts it on top.
  const [raised] = useState(() => typeof document !== "undefined" && !!document.activeElement?.closest("[data-popover]"));
  useScrollLock(present && !contained);
  useFocusTrap(ref, present);
  useDismiss(present, onClose, [ref], { escape: dismissible, outside: dismissible });

  // Tab is resolved here, on the innermost surface, so a dialog opened from another dialog keeps its own order.
  function key(event: KeyboardEvent) {
    const root = ref.current;
    if (event.key !== "Tab" || !root) return;
    event.stopPropagation();
    const stops = tabStops(root), current = document.activeElement;
    const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
    const lost = !root.contains(current) || (event.shiftKey && current === root);
    if (stops.length && current !== edge && !lost) return;
    event.preventDefault();
    (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
  }

  // A press on the scrim must not take focus out of the dialog, least of all one that only its own actions close.
  function press(event: MouseEvent<HTMLElement>) {
    const target = event.target as Node;
    if (event.currentTarget.contains(target) && !ref.current?.contains(target)) event.preventDefault();
  }

  return {
    present,
    layer: { onKeyDown: key, onMouseDown: press, inert: !present, style: { pointerEvents: present ? undefined : "none", zIndex: raised ? "var(--uf-z-pop)" : undefined } as const },
    surface: { "aria-modal": present ? true : undefined, tabIndex: -1 } as const
  };
}

/** Copy that crossfades in place when it changes, for titles that follow a step or a saved name. Elements pass through as they are. */
export function DialogText({ children }: { children: ReactNode }) {
  const calm = useReducedMotion();
  if (typeof children !== "string" && typeof children !== "number") return children;
  return (
    <span style={{ position: "relative", display: "block" }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={children} style={{ display: "block" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: calm ? 0 : .12 } }} transition={{ duration: calm ? 0 : .2 }}
        >{children}</motion.span>
      </AnimatePresence>
    </span>
  );
}

export default DialogLayer;
