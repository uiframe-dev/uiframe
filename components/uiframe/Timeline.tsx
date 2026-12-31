/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, ArrowDown01Icon, Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, useRoving, VisuallyHidden, useReducedMotion } from "./core";
import css from "./Timeline.module.css";

export type TimelineTone = "neutral" | "success" | "warning" | "danger";

export type TimelineItem = {
  id: string;
  /** ISO string or epoch milliseconds. */
  at: string | number;
  title: ReactNode;
  /** Who did it. Shown before the title; its initials fill the marker when there is no icon or avatar. */
  actor?: string;
  /** Quiet line under the title. */
  meta?: ReactNode;
  /** Opens under the row. */
  detail?: ReactNode;
  icon?: ReactNode;
  /** An image or custom mark that fills the round marker. */
  avatar?: ReactNode;
  tone?: TimelineTone;
};

export type TimelineProps = {
  /** In any order; the newest shows first. */
  items: TimelineItem[];
  /** Reference time for "5m" labels and day groups, in epoch milliseconds. */
  now: number;
  /** Accessible name of the feed. */
  label: string;
  /** Fixed by default, so the server and the browser print the same text. */
  timeZone?: string;
  locale?: string;
  /** Ids of the items whose detail is open. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Caps the height; day labels stay pinned while items scroll. */
  maxHeight?: number | string;
  /** Level of the day headings. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Shown when there are no items. */
  empty?: ReactNode;
  flush?: boolean;
  className?: string;
};

const toneMarks = {
  success: { icon: Tick02Icon, word: "Success: " },
  warning: { icon: AlertCircleIcon, word: "Warning: " },
  danger: { icon: Cancel01Icon, word: "Failed: " }
} as const;
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

export function Timeline({
  items, now, label, timeZone = "UTC", locale = "en-US", expanded, defaultExpanded = [], onExpandedChange,
  maxHeight, headingLevel = 3, empty = "No activity yet", flush = false, className
}: TimelineProps) {
  const uid = useId();
  const calm = useReducedMotion() ?? false;
  const [openIds, setOpenIds] = useControllable(expanded, defaultExpanded, onExpandedChange);
  const [message, setMessage] = useState("");
  const rove = useRoving({ selector: "button[aria-expanded]", loop: false });
  const Heading = `h${headingLevel}` as "h3";
  const capped = maxHeight !== undefined;
  const scroller = useRef<HTMLDivElement>(null);
  // Rows without detail keep the arrow's place, so the times line up.
  const opens = items.some(item => item.detail != null);

  const format = useMemo(() => ({
    key: new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }),
    day: new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", month: "long", day: "numeric" }),
    old: new Intl.DateTimeFormat(locale, { timeZone, month: "long", day: "numeric", year: "numeric" }),
    clock: new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit" }),
    full: new Intl.DateTimeFormat(locale, { timeZone, dateStyle: "long", timeStyle: "short" })
  }), [timeZone, locale]);

  const days = useMemo(() => {
    const groups = new Map<string, (TimelineItem & { date: Date })[]>();
    items.map(item => ({ ...item, date: new Date(item.at) })).sort((a, b) => b.date.getTime() - a.date.getTime()).forEach(item => {
      const key = format.key.format(item.date);
      groups.set(key, [...(groups.get(key) ?? []), item]);
    });
    return [...groups];
  }, [items, format]);

  // Items that arrive after the first render are announced once.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const before = known.current;
    known.current = new Set(items.map(item => item.id));
    const fresh = before ? items.filter(item => !before.has(item.id)).length : 0;
    if (!fresh) return;
    setMessage(`${fresh} new ${fresh === 1 ? "update" : "updates"}`);
    // New items land at the top, so a capped feed goes there, unless someone is reading inside it.
    const box = scroller.current;
    if (box && !box.contains(document.activeElement)) box.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
  }, [items, calm]);

  const today = format.key.format(now), yesterday = format.key.format(now - 864e5);
  const dayName = (key: string, date: Date) => key === today ? "Today" : key === yesterday ? "Yesterday"
    : now - date.getTime() < 300 * 864e5 ? format.day.format(date) : format.old.format(date);
  function ago(date: Date) {
    const minutes = Math.floor((now - date.getTime()) / 6e4);
    // A clock that ticks once a minute can lag a fresh item by that much.
    if (minutes < -1 || minutes >= 720) return format.clock.format(date);
    return minutes < 1 ? "Now" : minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h`;
  }
  // A detail opened at the lower edge of a capped feed scrolls into view once it has unfolded.
  const opened = useRef<string | null>(null);
  function show(id: string, panel: string) {
    const box = scroller.current, node = document.getElementById(panel);
    if (!capped || opened.current !== id || !box || !node) return;
    opened.current = null;
    const below = node.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom;
    // The row that was pressed stays visible under the pinned day label.
    const room = node.parentElement!.getBoundingClientRect().top - box.getBoundingClientRect().top - 40;
    if (below > 0 && room > 0) box.scrollBy({ top: Math.min(below + 8, room), behavior: calm ? "auto" : "smooth" });
  }
  const toggle = (id: string) => {
    opened.current = openIds.includes(id) ? null : id;
    setOpenIds(openIds.includes(id) ? openIds.filter(item => item !== id) : [...openIds, id]);
  };

  return (
    <section aria-label={label} className={cx(css.root, flush && css.flush, className)}>
      <div
        ref={scroller}
        className={css.scroll}
        style={{ maxHeight }}
        tabIndex={capped ? 0 : undefined}
        role={capped ? "group" : undefined}
        aria-label={capped ? `${label}, scrollable` : undefined}
        onKeyDown={event => { if ((event.target as HTMLElement).matches("button[aria-expanded]")) rove(event); }}
      >
        {!items.length && <p className={css.empty}>{empty}</p>}
        <AnimatePresence initial={false}>
          {days.map(([key, list]) => (
            <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? 0 : .18 }}>
              <Heading className={css.heading}>
                {dayName(key, list[0].date)}
                <span>{list.length}<VisuallyHidden> {list.length === 1 ? "update" : "updates"}</VisuallyHidden></span>
              </Heading>
              <ol className={css.list}>
                <AnimatePresence initial={false}>
                  {list.map(item => {
                    const open = openIds.includes(item.id), panel = `${uid}-${item.id}`;
                    const tone = item.tone && item.tone !== "neutral" ? toneMarks[item.tone] : null;
                    const inner = (
                      <>
                        <span className={css.text}>
                          <span className={css.title}>
                            {tone && <VisuallyHidden>{tone.word}</VisuallyHidden>}
                            {item.actor && <b>{item.actor} </b>}{item.title}
                          </span>
                          {item.meta != null && <span className={css.meta}>{item.meta}</span>}
                        </span>
                        <time className={css.time} dateTime={item.date.toISOString()} title={format.full.format(item.date)}>{ago(item.date)}</time>
                      </>
                    );
                    return (
                      <motion.li
                        key={item.id}
                        className={css.item}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={calm ? { duration: 0 } : { height: springs.settle, opacity: { duration: .2 } }}
                      >
                        <span className={css.marker} data-tone={item.tone} aria-hidden="true">
                          {item.avatar ?? item.icon ?? (tone ? <HugeiconsIcon icon={tone.icon} {...glyph} /> : item.actor ? initials(item.actor) : <i />)}
                        </span>
                        {item.detail == null ? <div className={css.row}>{inner}{opens && <span className={css.arrow} />}</div> : (
                          <>
                            <button type="button" className={css.row} aria-expanded={open} aria-controls={panel} onClick={() => toggle(item.id)}>
                              {inner}
                              <span className={css.arrow}><HugeiconsIcon icon={ArrowDown01Icon} {...glyph} size={14} /></span>
                            </button>
                            <motion.div
                              id={panel}
                              className={css.detail}
                              inert={!open}
                              initial={false}
                              animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
                              onAnimationComplete={() => show(item.id, panel)}
                              transition={calm ? { duration: 0 } : { height: springs.move, opacity: { duration: .16 } }}
                            >
                              <div className={css.body}>{item.detail}</div>
                            </motion.div>
                          </>
                        )}
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ol>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      <VisuallyHidden role="status">{message}</VisuallyHidden>
    </section>
  );
}

export default Timeline;
