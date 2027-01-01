/* UIFrame. MIT licence. */
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useTransform } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon, ArrowRight02Icon, Cancel01Icon, PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { VisuallyHidden, cx, glyph, springs, tabStops, useControllable, useReducedMotion } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./AnnouncementBar.module.css";

export type AnnouncementBarMessage = {
  id: string;
  message: ReactNode;
  action?: { label: string; href?: string; onPress?: () => void };
  /** Counts down to a moment, such as the end of an offer. Give strings an offset, so everyone sees the same end. */
  countdown?: { to: Date | number | string; label?: string };
};
export type AnnouncementBarProps = {
  messages: readonly AnnouncementBarMessage[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Milliseconds per message. */
  interval?: number;
  /** Moves through the messages by itself. Always off when the visitor prefers reduced motion. */
  autoPlay?: boolean;
  /** Previous, pause and next. Shown by default whenever there is more than one message. */
  controls?: boolean;
  dismissible?: boolean;
  tone?: "neutral" | "accent";
  /** Remembers a dismissal in this browser under this key. Use a new key for a new campaign. */
  rememberAs?: string;
  onCountdownEnd?: (message: AnnouncementBarMessage) => void;
  label?: string;
  className?: string;
  ref?: Ref<HTMLElement>;
};

const stored = (key: string) => `uf-announcement:${key}`;
/** Forgets a remembered dismissal, so the bar with this key shows again. */
export function forgetAnnouncementBar(key: string) {
  try { window.localStorage.removeItem(stored(key)); } catch { /* storage can be blocked */ }
}

function Timer({ to, label, onEnd }: { to: Date | number | string; label?: string; onEnd: () => void }) {
  const end = new Date(to).getTime();
  const [now, setNow] = useState<number | null>(null);
  const finish = useRef(onEnd);
  finish.current = onEnd;
  useEffect(() => {
    let timer = 0, ran = false;
    const tick = () => {
      const at = Date.now(), left = end - at;
      setNow(at);
      if (left > 0) { ran = true; timer = window.setTimeout(tick, left % 1000 || 1000); }
      else if (ran) finish.current();
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [end]);
  if (Number.isNaN(end)) return null;
  const total = now === null ? 0 : Math.max(0, Math.ceil((end - now) / 1000));
  const days = Math.floor(total / 86400), hours = Math.floor(total % 86400 / 3600), minutes = Math.floor(total % 3600 / 60);
  const two = (value: number) => String(value).padStart(2, "0");
  const count = (value: number, unit: string) => `${value} ${unit}${value === 1 ? "" : "s"}`;
  const words = [days && count(days, "day"), hours && count(hours, "hour"), count(minutes, "minute")].filter(Boolean).join(", ");
  return (
    <span className={css.timer} role="timer" data-pending={now === null || undefined}>
      {label && <span>{label} </span>}
      <VisuallyHidden>{now === null ? "" : total ? words : "Ended"}</VisuallyHidden>
      <span className={css.time} aria-hidden="true">
        {/* Before the clock is read the days keep their room, so the line does not move when they come. */}
        {(days > 0 || now === null) && <CountdownDigits value={`${days}d `} direction="down" />}
        <CountdownDigits value={two(hours)} direction="down" tens={3} />:
        <CountdownDigits value={two(minutes)} direction="down" tens={6} />:
        <CountdownDigits value={two(total % 60)} direction="down" tens={6} />
      </span>
    </span>
  );
}

const faces = {
  enter: (way: number) => ({ opacity: 0, y: way * 14 }),
  rest: { opacity: 1, y: 0 },
  leave: (way: number) => ({ opacity: 0, y: way * -14 })
};

function Face({ message, way, calm, position, onHeight, onCountdownEnd }: {
  message: AnnouncementBarMessage; way: number; calm: boolean; position?: string;
  onHeight: (height: number) => void; onCountdownEnd?: (message: AnnouncementBarMessage) => void;
}) {
  const node = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  useLayoutEffect(() => {
    const box = node.current;
    if (!box || !present) return;
    const read = () => onHeight(box.offsetHeight);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box);
    return () => watch.disconnect();
  }, [onHeight, present]);
  const { action, countdown } = message;
  const copy = action && <>{action.label}<HugeiconsIcon icon={ArrowRight02Icon} {...glyph} size={14} /></>;
  return (
    <motion.div ref={node} className={css.face} data-leaving={!present || undefined} custom={calm ? 0 : way} variants={faces} initial="enter" animate="rest" exit="leave"
      transition={{ y: springs.settle, opacity: { duration: calm ? 0 : .18 } }}
      role={position ? "group" : undefined} aria-roledescription={position ? "slide" : undefined} aria-label={position} inert={!present || undefined}>
      <span className={css.message}>{message.message}</span>
      {countdown && <Timer to={countdown.to} label={countdown.label} onEnd={() => onCountdownEnd?.(message)} />}
      {action && (action.href
        ? <a className={css.action} href={action.href} onClick={action.onPress}>{copy}</a>
        : <button type="button" className={css.action} onClick={action.onPress}>{copy}</button>)}
    </motion.div>
  );
}

/** The control Tab would reach next once `node` is gone. It stays inside the dialog that holds `node`. */
function controlAfter(node: HTMLElement): HTMLElement | undefined {
  const stops = tabStops(node.closest<HTMLElement>("dialog, [aria-modal='true']") ?? document.body).filter(stop => !node.contains(stop));
  return stops.find(stop => node.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING) ?? stops.at(-1);
}
/** Hands the focus on when `node` leaves with it. After a tap it skips fields, which would open the phone's keyboard. */
function handOn(node: HTMLElement | null) {
  const now = document.activeElement;
  if (!node?.contains(now)) return;
  const next = controlAfter(node), typed = now!.matches(":focus-visible");
  if (next && (typed || !next.matches("input, select, textarea, [contenteditable]"))) next.focus({ preventScroll: !typed });
}

const round = 2 * Math.PI * 9;

export function AnnouncementBar({
  messages, open, defaultOpen = true, onOpenChange, index, defaultIndex = 0, onIndexChange, interval = 6000, autoPlay = true,
  controls = true, dismissible = true, tone = "neutral", rememberAs, onCountdownEnd, label = "Announcements", className, ref
}: AnnouncementBarProps) {
  const calm = !!useReducedMotion();
  const total = messages.length;
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const [at, setAt] = useControllable(index, defaultIndex, onIndexChange);
  const [known, setKnown] = useState(false);
  const [way, setWay] = useState(1);
  const [stopped, setStopped] = useState(false);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [away, setAway] = useState(false);
  const current = total ? ((at % total) + total) % total : 0;

  // Read before the first paint, so a dismissed bar never flashes.
  useLayoutEffect(() => {
    if (!rememberAs || open !== undefined) return;
    try { setKnown(window.localStorage.getItem(stored(rememberAs)) === "dismissed"); } catch { /* storage can be blocked */ }
  }, [rememberAs, open]);
  function dismiss() {
    if (rememberAs) try { window.localStorage.setItem(stored(rememberAs), "dismissed"); } catch { /* storage can be blocked */ }
    setShown(false);
  }

  useEffect(() => {
    const read = () => setAway(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);

  const visible = shown && !known;
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!visible) handOn(bar.current); }, [visible]);
  const several = total > 1;
  const rotates = autoPlay && !calm && several;
  const runs = rotates && visible && !stopped && !hover && !focus && !away;
  const go = (step: number) => { setWay(step); setAt(((current + step) % total + total) % total); };
  const advance = useRef(go);
  advance.current = go;

  // The ring is the clock itself: pausing stops it where it is, resuming spends what was left.
  const spent = useMotionValue(0);
  const dash = useTransform(spent, part => round * (1 - part));
  useEffect(() => { spent.jump(0); }, [current, spent]);
  useEffect(() => {
    if (!runs) return;
    const clock = animate(spent, 1, {
      duration: interval / 1000 * (1 - spent.get()), ease: "linear", onComplete: () => advance.current(1)
    });
    return () => clock.stop();
  }, [runs, current, interval, spent]);

  const [height, setHeight] = useState<number | "auto">("auto");
  const onHeight = useCallback((next: number) => setHeight(next), []);
  const message = messages[current];
  if (!message) return null;

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.section key="bar" ref={ref} className={cx(css.root, className)} aria-label={label}
          aria-roledescription={several ? "carousel" : undefined}
          initial={{ height: calm ? "auto" : 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: calm ? "auto" : 0, opacity: 0 }}
          transition={calm ? { duration: .12 } : { ...springs.settle, opacity: { duration: .18 } }}
          onPointerEnter={event => { if (event.pointerType === "mouse") setHover(true); }} onPointerLeave={() => setHover(false)}
          onFocus={event => { if (event.target.matches(":focus-visible")) setFocus(true); }}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocus(false); }}>
          <div ref={bar} className={css.bar} data-tone={tone} data-several={(several && controls) || undefined}>
            <motion.div className={css.view} initial={false} animate={{ height }} transition={calm ? { duration: 0 } : springs.settle}
              aria-live={several ? (runs ? "off" : "polite") : undefined}>
              <AnimatePresence initial={false} custom={calm ? 0 : way}>
                <Face key={message.id} message={message} way={way} calm={calm} position={several ? `${current + 1} of ${total}` : undefined}
                  onHeight={onHeight} onCountdownEnd={onCountdownEnd} />
              </AnimatePresence>
            </motion.div>
            {(several && controls || dismissible) && (
              <div className={css.controls}>
                {several && controls && <>
                  <button type="button" className={css.icon} aria-label="Previous announcement" onClick={() => go(-1)}>
                    <HugeiconsIcon icon={ArrowLeft01Icon} {...glyph} />
                  </button>
                  {rotates && (
                    <button type="button" className={css.icon} aria-label={stopped ? "Resume announcements" : "Pause announcements"} onClick={() => setStopped(!stopped)}>
                      <svg className={css.ring} viewBox="0 0 22 22" aria-hidden="true">
                        <circle cx="11" cy="11" r="9" />
                        <motion.circle cx="11" cy="11" r="9" strokeDasharray={round} style={{ strokeDashoffset: dash }} />
                      </svg>
                      <HugeiconsIcon icon={stopped ? PlayIcon : PauseIcon} size={10} strokeWidth={2.4} aria-hidden />
                    </button>
                  )}
                  <button type="button" className={css.icon} aria-label="Next announcement" onClick={() => go(1)}>
                    <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} />
                  </button>
                </>}
                {dismissible && (
                  <button type="button" className={cx(css.icon, css.dismiss)} aria-label="Dismiss announcements" onClick={dismiss}>
                    <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

export default AnnouncementBar;
