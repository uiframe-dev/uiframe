/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, useControllable, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./ExpandableText.module.css";

export type ExpandableTextProps = {
  /** Text, paragraphs and inline links. All of it stays readable to assistive technology while clamped. */
  children: ReactNode;
  /** Lines visible while closed. */
  lines?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  moreLabel?: string;
  lessLabel?: string;
  className?: string;
};

/** Long text held to a few lines with a way to read the rest. The toggle appears only when something is hidden. */
export function ExpandableText({
  children, lines = 3, open, defaultOpen = false, onOpenChange, moreLabel = "Read more", lessLabel = "Show less", className
}: ExpandableTextProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const [size, setSize] = useState<{ short: number; full: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLSpanElement>(null);
  const previous = useRef(shown);
  const id = useId();
  const calm = useReducedMotion();

  // The ruler is exactly `lines` lines tall in the text's own line height, so no font arithmetic is needed.
  useIsoLayoutEffect(() => {
    const mark = ruler.current, copy = text.current;
    if (!mark || !copy) return;
    const measure = () => {
      const short = mark.offsetHeight, full = copy.offsetHeight;
      setSize(old => old && old.short === short && old.full === full ? old : { short, full });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(mark);
    watch.observe(copy);
    return () => watch.disconnect();
  }, [lines]);

  // Until it is measured, a few words are taken for short text, so the toggle does not appear and leave again.
  const few = typeof children === "string" && children.length < lines * 32;
  const long = size === null ? !few : size.full > size.short + 1;
  const moves = previous.current !== shown && !calm;
  useEffect(() => { previous.current = shown; }, [shown]);
  // The measured height is written one frame later, so the limit from the stylesheet holds until then.
  const [held, setHeld] = useState(true);
  useEffect(() => {
    if (!size || !held) return;
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setHeld(false)); });
    return () => cancelAnimationFrame(frame);
  }, [size, held]);

  function toggle() {
    // Closing from far down would leave the reader below the text, so its start comes back into view.
    if (shown && root.current && root.current.getBoundingClientRect().top < 0) {
      root.current.scrollIntoView({ block: "start", behavior: calm ? "instant" : "smooth" });
    }
    setShown(!shown);
  }
  function reveal(event: FocusEvent) {
    const frame = box.current;
    if (shown || !long || !frame) return;
    if (event.target.getBoundingClientRect().bottom > frame.getBoundingClientRect().top + (size?.short ?? 0) + 1 || frame.scrollTop > 0) {
      frame.scrollTop = 0;
      setShown(true);
    }
  }

  return (
    <div ref={root} className={cx(css.root, className)} style={{ "--lines": lines } as CSSProperties}>
      <motion.div
        ref={box} id={id} className={css.box} data-clamped={(long && !shown) || undefined} data-held={held || undefined} onFocus={reveal}
        initial={false} animate={{ height: size ? (long && !shown ? size.short : size.full) : "auto" }}
        transition={moves ? { duration: shown ? .32 : .24, ease: [.22, 1, .36, 1] } : { duration: 0 }}
      >
        <span ref={ruler} className={css.ruler} aria-hidden="true" />
        <div ref={text} className={css.text}>{children}</div>
      </motion.div>
      {long && (
        <button type="button" className={css.toggle} aria-expanded={shown} aria-controls={id} onClick={toggle}>
          {/* Both labels hold the same cell, so the chevron stays put when they swap. */}
          <span className={css.labels}>
            <span data-on={!shown || undefined} aria-hidden={shown || undefined}>{moreLabel}</span>
            <span data-on={shown || undefined} aria-hidden={!shown || undefined}>{lessLabel}</span>
          </span>
          <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.icon} />
        </button>
      )}
    </div>
  );
}

export default ExpandableText;
