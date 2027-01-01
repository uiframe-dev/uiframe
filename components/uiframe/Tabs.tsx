/* UIFrame. MIT licence. */
"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, useRoving, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./Tabs.module.css";

export type TabsItem = {
  value: string;
  label: ReactNode;
  /** The panel. Leave it out on every item to use the strip alone and render the view yourself. */
  content?: ReactNode;
  icon?: ReactNode;
  /** Quiet number after the label. */
  count?: number;
  disabled?: boolean;
};

export type TabsProps = {
  items: readonly TabsItem[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible name of the tab strip. */
  label: string;
  variant?: "pill" | "line";
  /** Tabs share the full width equally. */
  stretch?: boolean;
  /** Keeps every panel in the document so its inputs and scroll position survive switching. */
  keepMounted?: boolean;
  /** Set it when you render the view yourself: the id of that element, so the active tab points at it. */
  panelId?: string;
  /** Ids for the tabs become `${tabIdPrefix}-${value}`, so your own panel can be labelled by the active tab. */
  tabIdPrefix?: string;
  className?: string;
};

/** An arrow goes away at the end of the strip, so a press on it must not take focus with it. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

function Panel({ id, tab, direction, ref, children }: { id: string; tab: string; direction: number; ref?: Ref<HTMLDivElement>; children: ReactNode }) {
  const present = useIsPresent();
  const calm = useReducedMotion();
  return (
    <motion.div
      ref={ref} id={present ? id : undefined} role="tabpanel" aria-labelledby={tab} tabIndex={0} inert={!present} className={css.panel}
      initial={calm ? false : { opacity: 0, x: direction * 6 }} animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, transition: { duration: calm ? 0 : .08 } }}
      transition={{ ...springs.move, opacity: { duration: .18 } }}
    >{children}</motion.div>
  );
}

/** Peer views of one subject, one visible at a time. Arrow keys move and select; the strip scrolls when it runs out of room. */
export function Tabs({
  items, value, defaultValue, onChange, label, variant = "pill", stretch = false, keepMounted = false, panelId: ownPanel, tabIdPrefix, className
}: TabsProps) {
  const [active, setActive] = useControllable(value, defaultValue ?? items.find(item => !item.disabled)?.value ?? "", onChange);
  const id = useId();
  const calm = useReducedMotion();
  const strip = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const height = useRef<number | null>(null);
  const [more, setMore] = useState({ left: false, right: false });
  const index = items.findIndex(item => item.value === active);
  const last = useRef({ index, direction: 1 });
  if (last.current.index !== index) last.current = { index, direction: index > last.current.index ? 1 : -1 };
  const views = items.some(item => item.content !== undefined);
  const current = items[index];
  const tabId = (item: TabsItem) => tabIdPrefix ? `${tabIdPrefix}-${item.value}` : `${id}-tab-${items.indexOf(item)}`;
  const panelId = (item: TabsItem) => `${id}-panel-${items.indexOf(item)}`;
  const roving = useRoving({ selector: "[role='tab']", orientation: "horizontal" });

  function select(next: string) { if (next !== active) setActive(next); }
  function key(event: KeyboardEvent<HTMLElement>) {
    roving(event);
    const next = (document.activeElement as HTMLElement | null)?.dataset.tab;
    if (event.defaultPrevented && next !== undefined && strip.current?.contains(document.activeElement)) select(next);
  }

  const measure = useCallback(() => {
    const node = strip.current;
    if (!node) return;
    const left = node.scrollLeft > 1, right = node.scrollLeft < node.scrollWidth - node.clientWidth - 1;
    setMore(old => old.left === left && old.right === right ? old : { left, right });
  }, []);
  useEffect(() => {
    const node = strip.current;
    if (!node) return;
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    if (node.firstElementChild) watch.observe(node.firstElementChild);
    return () => watch.disconnect();
  }, [measure]);

  // Bring the chosen tab out from under the edge. Only the strip moves, never the page.
  useEffect(() => {
    const node = strip.current, tab = node?.querySelector<HTMLElement>("[aria-selected='true']");
    if (!node || !tab || node.scrollWidth <= node.clientWidth) return;
    const box = node.getBoundingClientRect(), own = tab.getBoundingClientRect(), pad = 40;
    const delta = own.left < box.left + pad ? own.left - box.left - pad : own.right > box.right - pad ? own.right - box.right + pad : 0;
    if (delta) node.scrollBy({ left: delta, behavior: calm ? "instant" : "smooth" });
  }, [active, calm]);

  // Content below the tabs glides to the new panel's height instead of jumping.
  useIsoLayoutEffect(() => {
    const box = stage.current;
    if (!box) return;
    const from = height.current, to = box.offsetHeight;
    height.current = to;
    const watch = new ResizeObserver(() => { height.current = box.offsetHeight; });
    let glide: Animation | undefined;
    if (from !== null && Math.abs(from - to) > 1 && !calm && box.animate) {
      box.dataset.moving = "";
      glide = box.animate([{ height: from + "px" }, { height: to + "px" }], { duration: 280, easing: "cubic-bezier(.22, 1, .36, 1)" });
      glide.onfinish = () => { delete box.dataset.moving; };
    }
    watch.observe(box);
    return () => { watch.disconnect(); glide?.cancel(); delete box.dataset.moving; };
  }, [active, calm]);

  const nudge = (way: number) => strip.current?.scrollBy({ left: way * strip.current.clientWidth * .7, behavior: calm ? "instant" : "smooth" });

  return (
    <div className={cx(css.root, css[variant], stretch && css.stretch, className)}>
      <div className={css.shell} data-left={more.left || undefined} data-right={more.right || undefined}>
        <motion.div ref={strip} layoutScroll className={css.strip} onScroll={measure}>
          <div role="tablist" aria-label={label} className={css.list} onKeyDown={key}>
            {items.map(item => {
              const chosen = item.value === active;
              return (
                <button
                  key={item.value} type="button" role="tab" id={tabId(item)} data-tab={item.value} className={css.tab}
                  aria-selected={chosen} aria-controls={views ? (chosen || keepMounted ? panelId(item) : undefined) : chosen ? ownPanel : undefined}
                  tabIndex={chosen || (index < 0 && item === items[0]) ? 0 : -1} disabled={item.disabled} onClick={() => select(item.value)}
                >
                  {chosen && (
                    <motion.span
                      layoutId={id} layoutDependency={active} className={css.mark} aria-hidden="true"
                      transition={calm ? { duration: 0 } : springs.move}
                    />
                  )}
                  {item.icon}
                  <span className={css.label}>{item.label}</span>
                  {item.count !== undefined && <span className={css.count}>{item.count}</span>}
                </button>
              );
            })}
          </div>
        </motion.div>
        {/* Pointer shortcuts only: the keyboard already reaches every tab with the arrow keys. */}
        {more.left && <button type="button" tabIndex={-1} aria-label="Scroll tabs left" className={cx(css.more, css.left)} onMouseDown={keepFocus} onClick={() => nudge(-1)}><HugeiconsIcon icon={ArrowLeft01Icon} {...glyph} /></button>}
        {more.right && <button type="button" tabIndex={-1} aria-label="Scroll tabs right" className={cx(css.more, css.right)} onMouseDown={keepFocus} onClick={() => nudge(1)}><HugeiconsIcon icon={ArrowRight01Icon} {...glyph} /></button>}
      </div>
      {views && (
        <div ref={stage} className={css.stage}>
          {keepMounted
            ? items.map(item => (
              <div key={item.value} role="tabpanel" id={panelId(item)} aria-labelledby={tabId(item)} tabIndex={0} hidden={item.value !== active} className={css.panel}>{item.content}</div>
            ))
            : (
              <AnimatePresence mode="popLayout" initial={false}>
                {current && <Panel key={current.value} id={panelId(current)} tab={tabId(current)} direction={last.current.direction}>{current.content}</Panel>}
              </AnimatePresence>
            )}
        </div>
      )}
    </div>
  );
}

export default Tabs;
