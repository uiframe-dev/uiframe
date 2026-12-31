/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, type ReactElement, type ReactNode } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { cx, glyph, springs, useControllable, useReducedMotion } from "./core";
import { DialogLayer, DialogText, useDialogLayer } from "./DialogLayer";
import css from "./Dialog.module.css";

/** Content, or a function that receives `close`. */
export type DialogSlot = ReactNode | ((close: () => void) => ReactNode);

export type DialogProps = {
  /** The control that opens the dialog. Focus returns to it on close. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: DialogSlot;
  /** Action row, pinned under the scrolling body. The first control in the dialog gets focus unless one has `data-autofocus`. */
  footer?: DialogSlot;
  size?: "sm" | "md" | "lg";
  /** Use "alertdialog" when the person must answer before going on. */
  role?: "dialog" | "alertdialog";
  /** False removes Escape, outside press and the close button; only your own actions close it. */
  dismissible?: boolean;
  closeLabel?: string;
  className?: string;
};

type SurfaceProps = Omit<DialogProps, "trigger" | "open" | "defaultOpen" | "onOpenChange"> & { onClose: () => void };

function Surface({
  onClose, title, description, children, footer, size = "sm", role = "dialog", dismissible = true, closeLabel = "Close dialog", className
}: SurfaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const calm = useReducedMotion();
  const { layer, surface } = useDialogLayer(ref, onClose, dismissible);
  const fill = (slot: DialogSlot) => typeof slot === "function" ? slot(onClose) : slot;
  const leave = { duration: calm ? 0 : .14 };
  return (
    <div className={css.layer} {...layer}>
      <motion.div
        className={css.scrim} aria-hidden="true"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: leave }} transition={{ duration: calm ? 0 : .18 }}
      />
      <motion.div
        {...surface} ref={ref} role={role} className={cx(css.panel, css[size], className)}
        aria-labelledby={id + "-title"} aria-describedby={description ? id + "-text" : undefined}
        initial={calm ? { opacity: 0 } : { opacity: 0, y: 8, scale: .96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={calm ? { opacity: 0, transition: leave } : { opacity: 0, y: 4, scale: .98, transition: leave }}
        transition={calm ? { duration: 0 } : { ...springs.move, opacity: { duration: .14 } }}
      >
        <header className={cx(css.head, dismissible && css.closable)}>
          <h2 id={id + "-title"} className={css.title}><DialogText>{title}</DialogText></h2>
          {description && <p id={id + "-text"} className={css.text}><DialogText>{description}</DialogText></p>}
        </header>
        {children != null && <div className={css.body}>{fill(children)}</div>}
        {footer != null && <footer className={css.foot}>{fill(footer)}</footer>}
        {/* Last in the order, so opening lands on the content rather than on the way out. */}
        {dismissible && (
          <Button variant="ghost" size="sm" iconOnly className={css.close} aria-label={closeLabel} onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
          </Button>
        )}
      </motion.div>
    </div>
  );
}

/** A modal surface for a decision or a short task that has to finish before the page continues. */
export function Dialog({ trigger, open, defaultOpen = false, onOpenChange, ...surface }: DialogProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  return (
    <DialogLayer trigger={trigger} open={shown} onOpen={() => setShown(true)}>
      <Surface key="dialog" {...surface} onClose={() => setShown(false)} />
    </DialogLayer>
  );
}

export default Dialog;
