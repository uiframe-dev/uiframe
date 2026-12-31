/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useReducedMotion } from "./core";
import css from "./Breadcrumb.module.css";

export type BreadcrumbItem = {
  label: string;
  href?: string;
  /** Runs when the crumb is chosen. Prevent default to route on the client; without `href` the crumb is a button. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  icon?: ReactNode;
};

export type BreadcrumbProps = {
  /** From the root to the current page, which comes last. */
  items: readonly BreadcrumbItem[];
  /** Folds the middle of a longer path behind a button that opens it in place. */
  maxItems?: number;
  label?: string;
  className?: string;
};

/** Shows where a page sits and leads back up. */
export function Breadcrumb({ items, maxItems, label = "Breadcrumb", className }: BreadcrumbProps) {
  const calm = useReducedMotion();
  const list = useRef<HTMLOListElement>(null);
  const path = items.map(item => item.label).join("/");
  const [unfolded, setUnfolded] = useState<string | null>(null);
  const limit = Math.max(2, maxItems ?? Infinity);
  const folded = items.length > limit && unfolded !== path;
  const tail = items.length - (limit - 1);
  const hidden = folded ? items.slice(1, tail) : [];
  const crumbs = items.map((item, index) => ({ item, index })).filter(({ index }) => !folded || index === 0 || index >= tail);

  // The crumb that was chosen becomes the current page, which is no control any more. Focus stays on it.
  const held = useRef<Element | null>(null);
  useEffect(() => {
    if (!held.current || held.current.isConnected) return;
    held.current = null;
    if (document.activeElement === document.body) list.current?.querySelector<HTMLElement>("[aria-current='page']")?.focus({ preventScroll: true });
  });

  function unfold() {
    setUnfolded(path);
    // The button is about to go; focus continues on the first crumb it revealed.
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>("[data-level='1'] :is(a, button)")?.focus());
  }

  const move = {
    layout: calm ? false : "position" as const, layoutDependency: path + folded,
    initial: calm ? false as const : { opacity: 0, x: -6 }, animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: calm ? 0 : -4, transition: { duration: calm ? 0 : .08 } },
    transition: calm ? { duration: 0 } : { ...springs.move, opacity: { duration: .18 } }
  };
  const chevron = <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} size={14} className={css.chevron} />;

  return (
    <nav aria-label={label} className={cx(css.root, className)}>
      <ol ref={list} className={css.list} onFocus={event => { held.current = event.target; }} onBlur={() => { held.current = null; }}>
        <AnimatePresence mode="popLayout" initial={false}>
          {crumbs.flatMap(({ item, index }) => {
            const current = index === items.length - 1;
            const inner = <>{item.icon}<span className={css.word}>{item.label}</span></>;
            // One flat list of keyed items, which is what AnimatePresence can track.
            return [
                <motion.li key={index + item.label} {...move} data-level={index} className={css.item}>
                  {current ? <span aria-current="page" tabIndex={-1} className={cx(css.crumb, css.current)}>{inner}</span>
                    : item.href ? <a href={item.href} className={css.crumb} onClick={item.onClick}>{inner}</a>
                    : item.onClick ? <button type="button" className={css.crumb} onClick={item.onClick}>{inner}</button>
                    : <span className={css.crumb}>{inner}</span>}
                  {!current && chevron}
                </motion.li>,
                index === 0 && folded && (
                  <motion.li key="fold" {...move} className={css.item}>
                    <button
                      type="button" className={cx(css.crumb, css.fold)} title={hidden.map(entry => entry.label).join(" / ")}
                      aria-label={`Show ${hidden.length} more ${hidden.length === 1 ? "level" : "levels"}`} onClick={unfold}
                    >…</button>
                    {chevron}
                  </motion.li>
                )
            ];
          })}
        </AnimatePresence>
      </ol>
    </nav>
  );
}

export default Breadcrumb;
