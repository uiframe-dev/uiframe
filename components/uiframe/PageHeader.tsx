/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type ReactNode, type UIEvent } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { Badge, type BadgeTone } from "./Badge";
import { Button } from "./Button";
import { CountdownDigits } from "./CountdownDigits";
import { DropdownMenu, type DropdownMenuItem } from "./DropdownMenu";
import { Tabs, type TabsItem } from "./Tabs";
import { cx, glyph, springs, useControllable, VisuallyHidden, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./PageHeader.module.css";

export type PageHeaderCrumb = { label: string; href?: string; onSelect?: () => void };
export type PageHeaderAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  /** Makes it a toggle. */
  pressed?: boolean;
  disabled?: boolean;
  loading?: boolean;
};
export type PageHeaderProps = {
  title: string;
  /** Parents of this page, outermost first. The page itself is added at the end. */
  breadcrumbs?: readonly PageHeaderCrumb[];
  status?: { label: string; tone?: BadgeTone };
  description?: ReactNode;
  /** Owner, dates and other small facts, in one wrapping row. */
  meta?: ReactNode;
  /** The main action. It stays visible at every width. */
  primary?: Omit<PageHeaderAction, "pressed">;
  /** Secondary actions. They move into the menu when the bar runs out of room. */
  actions?: readonly PageHeaderAction[];
  /** Always in the overflow menu. */
  menu?: readonly DropdownMenuItem[];
  tabs?: readonly Omit<TabsItem, "content">[];
  tab?: string;
  defaultTab?: string;
  onTabChange?: (tab: string) => void;
  /** Heading level of the title. */
  level?: 1 | 2;
  /** Drops the edge and radius, for when the block is the page. */
  flush?: boolean;
  /** Height of the block. Without it the block fills its container, and in a container without a height it grows to the viewport's. */
  height?: number | string;
  /** The page body. It scrolls under the header. */
  children?: ReactNode;
  className?: string;
};

const FOLD_AT = 24, OPEN_AT = 4, LEAD_ROOM = 220;

export function PageHeader({
  title, breadcrumbs = [], status, description, meta, primary, actions = [], menu = [], tabs = [],
  tab, defaultTab, onTabChange, level = 1, flush = false, height, children, className
}: PageHeaderProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const Heading = level === 1 ? "h1" : "h2";
  const [current, setCurrent] = useControllable(tab, defaultTab ?? tabs[0]?.value ?? "", onTabChange);
  const [folded, setFolded] = useState(false);
  const [tight, setTight] = useState<boolean | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const extra = useRef<HTMLDivElement>(null);
  const fixed = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  /** On the way back to the top, until it is reached or someone scrolls the body themselves. */
  const rising = useRef(false);

  // Measured rather than guessed from a breakpoint: labels, translations and the number of actions all change the need.
  useIsoLayoutEffect(() => {
    const row = bar.current, secondary = extra.current, trailing = fixed.current;
    if (!row || !secondary || !trailing) return;
    const measure = () => setTight(row.clientWidth < secondary.offsetWidth + trailing.offsetWidth + LEAD_ROOM);
    measure();
    const watch = new ResizeObserver(measure);
    for (const node of [row, secondary, trailing]) watch.observe(node);
    return () => watch.disconnect();
  }, [actions.length > 0]);

  function scroll(event: UIEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    // The header is open already on the way up. Folding it again would take the focus from the title.
    if (rising.current) { if (scrollTop <= OPEN_AT) rising.current = false; return; }
    if (folded) { if (scrollTop <= OPEN_AT) setFolded(false); return; }
    // Folding gives its height to the body. On a short page that would scroll it back to the top and open it again.
    const spare = scrollHeight - clientHeight - (intro.current?.offsetHeight ?? 0);
    if (scrollTop > FOLD_AT && spare > FOLD_AT * 2) {
      // The title becomes inert. Focus that is still on it would be lost to the page.
      if (intro.current?.contains(document.activeElement)) body.current?.focus({ preventScroll: true });
      setFolded(true);
    }
  }
  function choose(next: string) {
    if (body.current) body.current.scrollTop = folded ? FOLD_AT + 1 : 0;
    setCurrent(next);
  }
  const stay = () => { rising.current = false; };
  function toTop() {
    rising.current = !!body.current && body.current.scrollTop > OPEN_AT;
    body.current?.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" });
    setFolded(false);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  const moved: DropdownMenuItem[] = tight ? actions.map(action => action.pressed === undefined
    ? { id: action.id, label: action.label, icon: action.icon, disabled: action.disabled, busy: action.loading, onSelect: action.onSelect }
    : { type: "checkbox", id: action.id, label: action.label, checked: action.pressed, disabled: action.disabled, onChange: action.onSelect }) : [];
  const overflow: DropdownMenuItem[] = [
    ...moved, ...(moved.length && menu.length ? [{ type: "separator", id: `${uid}-rule` } as const] : []), ...menu
  ];
  const glide = reduced ? { duration: 0 } : { ...springs.move, opacity: { duration: .14 } };
  const active = tabs.find(item => item.value === current);
  // The strip draws whatever it is given as a label, so the count comes in with it and can roll when it changes.
  const strip = tabs.map(({ count, ...item }) => count === undefined ? item : {
    ...item,
    label: <>{item.label}<span className={css.count}><VisuallyHidden> {count}</VisuallyHidden><CountdownDigits value={String(count)} /></span></>
  });
  const badge = status && <Badge tone={status.tone} dot>{status.label}</Badge>;

  return (
    <section className={cx(css.root, flush && css.flush, className)} style={height === undefined ? undefined : { height, maxHeight: "none" }} aria-labelledby={`${uid}-title`}>
      <header className={cx(css.header, tabs.length > 0 && css.tabbed)} data-folded={folded || undefined}>
        <div ref={bar} className={css.bar}>
          <div className={css.lead}>
            <motion.nav aria-label="Breadcrumb" className={css.crumbs} inert={folded} initial={false}
              animate={{ opacity: folded ? 0 : 1, y: folded ? -8 : 0 }} transition={glide}>
              <ol>
                {breadcrumbs.map(crumb => (
                  <li key={crumb.label}>
                    {crumb.href
                      ? <a className={css.crumb} href={crumb.href} onClick={crumb.onSelect}>{crumb.label}</a>
                      : <button type="button" className={css.crumb} onClick={crumb.onSelect}>{crumb.label}</button>}
                    <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} size={14} />
                  </li>
                ))}
                {breadcrumbs.length > 0 && <li><span className={css.here} aria-current="page" title={title}>{title}</span></li>}
              </ol>
            </motion.nav>
            <motion.div className={css.compact} inert={!folded} initial={false}
              animate={{ opacity: folded ? 1 : 0, y: folded ? 0 : 10 }} transition={glide}>
              <button type="button" className={css.up} aria-label={`${title}, back to top`} title={title} onClick={toTop}>{title}</button>
              {badge && <span className={css.compactBadge}>{badge}</span>}
            </motion.div>
          </div>

          {actions.length > 0 && (
            <div className={css.fold} data-tight={tight || undefined} data-unmeasured={tight === null || undefined} inert={!!tight}>
              <div ref={extra} className={css.extra}>
                {actions.map(action => (
                  <Button key={action.id} variant="secondary" size="sm" aria-pressed={action.pressed} disabled={action.disabled}
                    loading={action.loading} onClick={action.onSelect}>{action.icon}{action.label}</Button>
                ))}
              </div>
            </div>
          )}
          <div ref={fixed} className={css.fixed}>
            {overflow.length > 0 && (
              <DropdownMenu label="More actions" items={overflow} iconOnly size="sm" variant="ghost" align="end"
                icon={<HugeiconsIcon icon={MoreHorizontalIcon} {...glyph} />} />
            )}
            {primary && (
              <Button size="sm" className={cx(css.primary, !!primary.icon && css.shrinks)} aria-label={primary.label}
                disabled={primary.disabled} loading={primary.loading} onClick={primary.onSelect}>
                {primary.icon}<span>{primary.label}</span>
              </Button>
            )}
          </div>
        </div>

        <motion.div className={css.intro} inert={folded} initial={false}
          animate={{ height: folded ? 0 : "auto", opacity: folded ? 0 : 1 }}
          transition={reduced ? { duration: 0 } : { height: springs.move, opacity: { duration: .14 } }}>
          <div ref={intro} className={css.introInner}>
            <div className={css.titleRow}>
              <Heading ref={heading} id={`${uid}-title`} className={css.title} tabIndex={-1}>{title}</Heading>
              {badge}
            </div>
            {description && <p className={css.description}>{description}</p>}
            {meta && <div className={css.meta}>{meta}</div>}
          </div>
        </motion.div>

        {tabs.length > 0 && (
          <Tabs className={css.tabs} variant="line" label={`${title} sections`} items={strip} value={current} onChange={choose}
            panelId={children !== undefined ? `${uid}-view` : undefined} tabIdPrefix={`${uid}-tab`} />
        )}
      </header>

      {children !== undefined && (
        <div ref={body} className={css.body} tabIndex={0} onScroll={scroll} onWheel={stay} onPointerDown={stay} onKeyDown={stay} onFocus={stay}
          id={`${uid}-view`} role={active ? "tabpanel" : "region"}
          aria-labelledby={active ? `${uid}-tab-${active.value}` : undefined} aria-label={active ? undefined : title}>
          <div key={current} className={css.page}>{children}</div>
        </div>
      )}
    </section>
  );
}

export default PageHeader;
