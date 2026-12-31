/* UIFrame. MIT licence. */
"use client";

import { useRef, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cx, VisuallyHidden, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./TextShimmer.module.css";

export type TextShimmerProps = {
  /** The status line. Keep it short; a new value fades in while the width glides. */
  children: string;
  /** True while work is going on. False lets the light fade and the text settle to its full colour. */
  active?: boolean;
  /** Seconds the light takes to cross the text. */
  duration?: number;
  as?: "span" | "p" | "div" | "strong" | "h2" | "h3" | "h4";
  /** Reads each new status to screen readers, politely. */
  announce?: boolean;
  className?: string;
  id?: string;
};

const contentWidth = (node: HTMLElement) => parseFloat(getComputedStyle(node).width);

/** A soft light that crosses a status line while work is going on. The words underneath are ordinary text at a readable
 *  contrast; the light is a second copy on top, so nothing depends on it. */
export function TextShimmer({
  children, active = true, duration = 1.8, as: Tag = "span", announce = false, className, id
}: TextShimmerProps) {
  const reduced = useReducedMotion();
  const stage = useRef<HTMLSpanElement>(null);
  const glide = useRef<Animation | null>(null);
  const width = useRef(0);

  useIsoLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const moving = glide.current?.playState === "running";
    const from = moving ? contentWidth(node) : width.current;
    glide.current?.cancel();
    delete node.dataset.moving;
    const next = width.current = contentWidth(node);
    if (from && Math.abs(from - next) > .5 && typeof node.animate === "function"
      && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      node.dataset.moving = "";
      const run = glide.current = node.animate(
        [{ width: from + "px" }, { width: next + "px" }], { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" }
      );
      run.onfinish = () => { delete node.dataset.moving; };
    }
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => {
      if (glide.current?.playState !== "running") width.current = contentWidth(node);
    });
    watch.observe(node);
    return () => watch.disconnect();
  }, [children]);

  // aria-busy tells screen readers to hold announcements back, so it is left off when each status should be read.
  const fade = { duration: reduced ? 0 : .28 };
  return (
    <Tag id={id} className={cx(css.shimmer, className)} data-active={active || undefined} aria-busy={(active && !announce) || undefined}
      style={{ "--sweep": duration * 1.35 + "s" } as CSSProperties}>
      <VisuallyHidden className={css.plain} aria-live={announce ? "polite" : undefined}>{children}</VisuallyHidden>
      <span ref={stage} className={css.stage} aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={children} className={css.label}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: reduced ? 0 : .12 } }}
            transition={fade}>
            <span className={css.words}>{children}</span>
            <AnimatePresence initial={false}>
              {/* Hidden in the stylesheet under reduced motion, so the server and the browser draw the same markup. */}
              {active && (
                <motion.span className={css.light} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={fade}>{children}</motion.span>
              )}
            </AnimatePresence>
          </motion.span>
        </AnimatePresence>
      </span>
    </Tag>
  );
}

export default TextShimmer;
