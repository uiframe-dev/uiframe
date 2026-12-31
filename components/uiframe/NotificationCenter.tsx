/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon, AlertCircleIcon, Cancel01Icon, CheckmarkCircle02Icon, InformationCircleIcon, Mail01Icon,
  Notification02Icon, Tick02Icon, TickDouble02Icon
} from "@hugeicons/core-free-icons";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { CountdownDigits } from "./CountdownDigits";
import { Popover } from "./Popover";
import { Skeleton } from "./Skeleton";
import { StatePanel } from "./StatePanel";
import { useSteadyClicks } from "./steadyClicks";
import { cx, glyph, springs, useControllable, VisuallyHidden, type Align, useReducedMotion } from "./core";
import css from "./NotificationCenter.module.css";

export type NotificationCenterTone = "info" | "success" | "warning" | "danger";
export type NotificationCenterItem = {
  id: string;
  title: string;
  description?: string;
  /** Short, already formatted: "4 min", "Yesterday". */
  time: string;
  /** Machine-readable form of `time`. */
  dateTime?: string;
  read?: boolean;
  tone?: NotificationCenterTone;
  /** A person behind the update. Shows their initials instead of the tone icon. */
  actor?: string;
  /** Heading the item sits under, for example "Today". Give neighbouring items the same one. */
  group?: string;
  /** The way to the thing the update is about. */
  action?: { label: string; onSelect: () => void };
};
export type NotificationCenterProps = {
  /** Newest first. The host owns them: apply the callbacks below and pass the new list back. */
  items: readonly NotificationCenterItem[];
  state?: "ready" | "loading" | "error";
  onRetry?: () => void;
  onReadChange?: (ids: string[], read: boolean) => void;
  onDismiss?: (ids: string[]) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: Align;
  label?: string;
  className?: string;
};

const toneIcons = {
  info: InformationCircleIcon, success: CheckmarkCircle02Icon, warning: Alert02Icon, danger: AlertCircleIcon
};
const views = ["all", "unread"] as const;

/** Opens and closes its own height, so the rows around it move with it. */
function Fold({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const shut = { height: 0, opacity: 0 };
  return (
    <motion.div className={cx(css.fold, className)} initial={shut} animate={{ height: "auto", opacity: 1 }} exit={shut}
      transition={reduced ? { duration: 0 } : { height: springs.move, opacity: { duration: .14 } }}>
      {children}
    </motion.div>
  );
}

type PanelProps = Pick<NotificationCenterProps, "items" | "state" | "onRetry" | "onReadChange" | "onDismiss"> & {
  label: string; onClose: () => void;
  /** On while a press repeats the last one in the panel on the same spot. */
  echo: RefObject<boolean>;
};

function Panel({ items, state, onRetry, onReadChange, onDismiss, label, onClose, echo }: PanelProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null), turned = useRef(-1000);
  // A dismissed or read update leaves, and the next one takes its place.
  useSteadyClicks(panel);
  // Without that row the panel is shorter, and the second half lands on the page, which would close the panel.
  useEffect(() => {
    let last: PointerEvent | null = null, timer = 0;
    function press(event: PointerEvent) {
      echo.current = !!last && event.timeStamp - last.timeStamp < 450 && Math.hypot(event.clientX - last.clientX, event.clientY - last.clientY) <= 24;
      last = panel.current?.contains(event.target as Node) ? event : null;
      clearTimeout(timer);
      timer = window.setTimeout(() => { echo.current = false; });
    }
    window.addEventListener("pointerdown", press, true);
    return () => { window.removeEventListener("pointerdown", press, true); clearTimeout(timer); echo.current = false; };
  }, [echo]);
  const [view, setView] = useState<typeof views[number]>("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const unread = items.filter(item => !item.read);
  const read = items.filter(item => item.read);
  const visible = view === "unread" ? unread : items;
  const ready = state === "ready";
  const ids = (list: readonly NotificationCenterItem[]) => list.map(item => item.id);

  /** The pressed control is about to leave with its row, so focus goes to the next row, or to the view buttons. */
  function handOff(leaving: string) {
    const at = visible.findIndex(item => item.id === leaving);
    const next = visible[at + 1] ?? visible[at - 1];
    const node = panel.current;
    const row = next && Array.from(node?.querySelectorAll<HTMLElement>("[data-row]") ?? []).find(item => item.dataset.row === next.id);
    (row ?? node?.querySelector<HTMLElement>("[aria-pressed='true']"))?.focus({ preventScroll: !row });
  }
  function toggleRead(item: NotificationCenterItem, event: MouseEvent) {
    // "Mark read" turns into "Mark unread" under the pointer, so the second half of a double click would take it back.
    if (event.detail && event.timeStamp - turned.current < 450) return;
    turned.current = event.timeStamp;
    if (view === "unread" && !item.read) { handOff(item.id); setExpanded(null); }
    onReadChange?.([item.id], !item.read);
  }
  function dismiss(item: NotificationCenterItem) {
    handOff(item.id);
    setExpanded(null);
    onDismiss?.([item.id]);
  }
  function bulk(run: () => void) {
    panel.current?.querySelector<HTMLElement>("[aria-pressed='true']")?.focus({ preventScroll: true });
    setExpanded(null);
    run();
  }

  return (
    <div ref={panel} className={css.sheet}>
      <header className={css.header}>
        <div className={css.headline}>
          <h2 className={css.title}>{label}</h2>
          {ready && unread.length > 0 && <span aria-hidden="true"><Badge tone="blue"><CountdownDigits value={String(unread.length)} /></Badge></span>}
        </div>
        <Button variant="ghost" size="sm" iconOnly aria-label={`Close ${label.toLowerCase()}`} onClick={onClose}>
          <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
        </Button>
      </header>

      <div className={css.toolbar}>
        <div className={css.views} role="group" aria-label="Show">
          {views.map(name => (
            <button key={name} type="button" className={css.view} aria-pressed={view === name}
              data-autofocus={view === name ? "" : undefined}
              onClick={() => { setView(name); setExpanded(null); }}>
              {view === name && <motion.span className={css.chosen} layoutId={`${id}-view`} layoutDependency={view}
                style={{ borderRadius: 10 }} transition={reduced ? { duration: 0 } : springs.snap} />}
              <span>{name === "all" ? "All" : "Unread"}</span>
            </button>
          ))}
        </div>
        {ready && unread.length > 0 && onReadChange && (
          <Button variant="ghost" size="sm" onClick={() => bulk(() => onReadChange(ids(unread), true))}>
            <HugeiconsIcon icon={TickDouble02Icon} {...glyph} />Mark all read
          </Button>
        )}
      </div>

      <div className={css.body} aria-busy={state === "loading" || undefined}>
        {state === "loading" && (
          <div className={css.bones} role="status">
            <VisuallyHidden>Loading {label.toLowerCase()}</VisuallyHidden>
            {[72, 54, 64, 48].map(width => (
              <div key={width} className={css.bone}>
                <Skeleton circle width={36} height={36} />
                <span><Skeleton width={width + "%"} height={12} /><Skeleton width={width - 18 + "%"} height={10} /></span>
              </div>
            ))}
          </div>
        )}
        {state === "error" && (
          <StatePanel tone="danger" size="sm" title="Couldn't load notifications" live="assertive"
            description="Check your connection and try again."
            actions={onRetry && <Button size="sm" variant="secondary" onClick={() => bulk(onRetry)}>Try again</Button>} />
        )}
        {ready && (
          <ul className={css.list} aria-label={view === "all" ? "All" : "Unread"}>
            <AnimatePresence initial={false}>
              {visible.map((item, index) => {
                const open = expanded === item.id;
                const tone = item.tone ?? "info";
                const heading = item.group && item.group !== visible[index - 1]?.group ? item.group : null;
                return (
                  <Row key={item.id}>
                    {heading && <h3 className={css.group}>{heading}</h3>}
                    <div className={css.item} data-open={open || undefined} data-read={item.read || undefined}>
                      <button type="button" className={css.toggle} data-row={item.id} aria-expanded={open}
                        onClick={() => setExpanded(open ? null : item.id)}>
                        {item.actor
                          ? <Avatar name={item.actor} size="md" decorative />
                          : <span className={cx(css.icon, css[tone])} aria-hidden="true">
                              <HugeiconsIcon icon={toneIcons[tone]} {...glyph} size={18} />
                            </span>}
                        <span className={css.copy}>
                          <span className={css.name}>
                            {!item.read && <VisuallyHidden>Unread: </VisuallyHidden>}{item.title}
                          </span>
                          {item.description && !open && <span className={css.preview}>{item.description}</span>}
                        </span>
                        <span className={css.side}>
                          <time dateTime={item.dateTime}>{item.time}</time>
                          <i className={css.dot} data-on={!item.read || undefined} aria-hidden="true" />
                        </span>
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <Fold>
                            <div className={css.details}>
                              {item.description && <p>{item.description}</p>}
                              <div className={css.actions}>
                                {item.action && (
                                  <Button size="sm" onClick={() => { onClose(); item.action?.onSelect(); }}>{item.action.label}</Button>
                                )}
                                {onReadChange && (
                                  <Button size="sm" variant="secondary" onClick={event => toggleRead(item, event)}>
                                    <HugeiconsIcon icon={item.read ? Mail01Icon : Tick02Icon} {...glyph} />
                                    {item.read ? "Mark unread" : "Mark read"}
                                  </Button>
                                )}
                                {onDismiss && <Button size="sm" variant="ghost" onClick={() => dismiss(item)}>Dismiss</Button>}
                              </div>
                            </div>
                          </Fold>
                        )}
                      </AnimatePresence>
                    </div>
                  </Row>
                );
              })}
              {visible.length === 0 && (
                <Row key="empty">
                  <StatePanel size="sm" live="off" icon={<HugeiconsIcon icon={Tick02Icon} {...glyph} size={20} />}
                    title={items.length ? "You're all caught up" : "No notifications"}
                    description={items.length ? "Nothing unread right now." : "New updates will appear here."}
                    actions={items.length > 0 && <Button size="sm" variant="secondary" onClick={() => bulk(() => setView("all"))}>View all updates</Button>} />
                </Row>
              )}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <AnimatePresence initial={false}>
        {ready && view === "all" && read.length > 0 && onDismiss && (
          <Fold className={css.foot}>
            <div className={css.footer}>
              <span>{read.length} read</span>
              <Button variant="ghost" size="sm" onClick={() => bulk(() => onDismiss(ids(read)))}>Clear read</Button>
            </div>
          </Fold>
        )}
      </AnimatePresence>
      <VisuallyHidden role="status">{ready ? `${unread.length} unread` : ""}</VisuallyHidden>
    </div>
  );
}

function Row({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const shut = { height: 0, opacity: 0 };
  // A row on its way out must not be reachable any more.
  const present = useIsPresent();
  return (
    <motion.li className={css.fold} inert={!present} initial={shut} animate={{ height: "auto", opacity: 1 }} exit={shut}
      transition={reduced ? { duration: 0 } : { height: springs.move, opacity: { duration: .14 } }}>
      {children}
    </motion.li>
  );
}

export function NotificationCenter({
  items, state = "ready", onRetry, onReadChange, onDismiss, open, defaultOpen = false, onOpenChange,
  align = "end", label = "Notifications", className
}: NotificationCenterProps) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const echo = useRef(false);
  const unread = state === "ready" ? items.filter(item => !item.read).length : 0;
  return (
    <span className={css.root}>
      <Popover flush label={label} align={align} gap={8} open={shown} onOpenChange={on => { if (on || !echo.current) setShown(on); }} className={cx(css.panel, className)}
        trigger={
          <Button variant="secondary" iconOnly aria-label={unread ? `${label}, ${unread} unread` : label}>
            <motion.span className={css.bell} initial={false} animate={{ rotate: shown && !reduced ? -12 : 0 }} transition={reduced ? { duration: 0 } : springs.snap}>
              <HugeiconsIcon icon={Notification02Icon} {...glyph} size={18} />
            </motion.span>
          </Button>
        }>
        {close => <Panel label={label} items={items} state={state} onRetry={onRetry} onReadChange={onReadChange} onDismiss={onDismiss} onClose={close} echo={echo} />}
      </Popover>
      <AnimatePresence initial={false}>
        {unread > 0 && (
          <motion.span className={css.count} aria-hidden="true"
            initial={{ opacity: 0, scale: reduced ? 1 : .7 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduced ? 1 : .7 }} transition={reduced ? { duration: 0 } : springs.snap}>
            <CountdownDigits value={unread > 99 ? "99+" : String(unread)} />
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export default NotificationCenter;
