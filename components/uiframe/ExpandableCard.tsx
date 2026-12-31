/* UIFrame. MIT licence. */
"use client";

import { useId, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, useReducedMotion, useIsoLayoutEffect } from "./core";
import { DialogText } from "./DialogLayer";
import css from "./ExpandableCard.module.css";

export type ExpandableCardProps = {
  title: ReactNode;
  /** Summary that is enough on its own while the card is closed. */
  description?: ReactNode;
  /** Icon or avatar before the title. */
  leading?: ReactNode;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Closed width limit in px. Fills its container when left out. */
  width?: number;
  /** Open width limit in px, for details that need more room. */
  expandedWidth?: number;
  className?: string;
};

/** A summary that opens into its details in place. The box really changes size, so text and corners never stretch. */
export function ExpandableCard({
  title, description, leading, children, open, defaultOpen = false, onOpenChange, width, expandedWidth, className
}: ExpandableCardProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const [room, setRoom] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const toggled = useRef(shown);
  const id = useId();
  const calm = useReducedMotion();

  useIsoLayoutEffect(() => {
    const node = track.current;
    if (!node) return;
    const measure = () => setRoom(node.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const wide = expandedWidth ?? width;
  const fit = (limit?: number) => room === null ? undefined : Math.min(room, limit ?? room);
  const cap = shown ? wide : width;
  // Only a toggle animates the width. A window resize is followed at once.
  const moves = toggled.current !== shown && !calm;
  useEffect(() => { toggled.current = shown; }, [shown]);
  const spring = calm ? { duration: 0 } : springs.move;

  function key(event: KeyboardEvent) {
    if (event.key !== "Escape" || !shown || event.defaultPrevented) return;
    event.preventDefault();
    setShown(false);
    button.current?.focus();
  }

  return (
    <div ref={track} className={css.track}>
      <motion.article
        className={cx(css.card, className)} data-open={shown || undefined} data-measured={room === null ? undefined : ""} onKeyDown={key}
        style={{ "--cap": cap ? cap + "px" : "100%" } as CSSProperties}
        initial={false} animate={{ width: fit(cap) ?? "100%" }} transition={moves ? spring : { duration: 0 }}
      >
        <button ref={button} type="button" className={css.row} aria-expanded={shown} aria-controls={id} onClick={() => setShown(!shown)}>
          {leading && <span className={css.leading}>{leading}</span>}
          <span className={css.copy}>
            <span className={css.title}>{title}</span>
            {description && <span className={css.text}><DialogText>{description}</DialogText></span>}
          </span>
          <motion.span className={css.icon} initial={false} animate={{ rotate: shown ? 180 : 0 }} transition={spring}>
            <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} />
          </motion.span>
        </button>
        <motion.div id={id} className={css.panel} inert={!shown} initial={false} animate={{ height: shown ? "auto" : 0 }} transition={spring}>
          {/* Laid out at its final width from the start, so lines do not rewrap while the box grows. */}
          <motion.div
            className={css.content} style={{ width: room === null ? undefined : (fit(wide) ?? 0) - 2 }}
            initial={false} animate={{ opacity: shown ? 1 : 0 }} transition={{ duration: calm ? 0 : shown ? .2 : .1 }}
          >{children}</motion.div>
        </motion.div>
      </motion.article>
    </div>
  );
}

export default ExpandableCard;
