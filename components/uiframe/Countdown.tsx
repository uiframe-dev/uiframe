/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { VisuallyHidden, cx, mergeRefs, useReducedMotion, useIsoLayoutEffect } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./Countdown.module.css";

export type CountdownUnit = "days" | "hours" | "minutes" | "seconds";
export type CountdownProps = {
  /** The moment to count to: a Date, epoch milliseconds, or an ISO string. A string without an offset is read as
   *  wall-clock time in `timeZone`, or UTC, never in the visitor's own zone. */
  target: Date | number | string;
  timeZone?: string;
  /** Units to show. The largest one absorbs what the missing ones would have held. */
  units?: readonly CountdownUnit[];
  size?: "large" | "compact";
  /** Accessible name, such as "Registration closes in". */
  label?: string;
  completeLabel?: ReactNode;
  /** Called once, when the target passes while the component is mounted. */
  onComplete?: () => void;
  /** Epoch milliseconds now. Pass a server-corrected clock when the device clock cannot be trusted. */
  clock?: () => number;
  className?: string;
  ref?: Ref<HTMLDivElement>;
};

const order: CountdownUnit[] = ["days", "hours", "minutes", "seconds"];
const span: Record<CountdownUnit, number> = { days: 864e5, hours: 36e5, minutes: 6e4, seconds: 1e3 };
const plural = (count: number, unit: CountdownUnit) => `${count} ${count === 1 ? unit.slice(0, -1) : unit}`;

/** How far a zone is ahead of UTC at a moment, in ms. */
function zoneOffset(at: number, timeZone: string): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", second: "numeric"
  }).formatToParts(at).map(part => [part.type, Number(part.value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - Math.floor(at / 1000) * 1000;
}

/** Resolves a countdown target to epoch milliseconds without consulting the device's time zone. NaN when unreadable. */
export function countdownEpoch(target: Date | number | string, timeZone = "UTC"): number {
  if (typeof target === "number") return target;
  if (target instanceof Date) return target.getTime();
  const text = target.trim();
  if (/(z|[+-]\d{2}:?\d{2})$/i.test(text) && text.includes("T")) return Date.parse(text);
  const wall = Date.parse((text.includes("T") ? text : text.replace(" ", "T") + (/\d:\d/.test(text) ? "" : "T00:00")) + "Z");
  if (Number.isNaN(wall) || timeZone === "UTC") return wall;
  // Twice, because the first guess can sit on the other side of a daylight-saving change.
  const guess = wall - zoneOffset(wall, timeZone);
  return wall - zoneOffset(guess, timeZone);
}

/** Splits a remaining time over the chosen units. The smallest rounds up, so zero only appears when time is out. */
function split(ms: number, units: CountdownUnit[]) {
  const least = span[units[units.length - 1]];
  let rest = Math.ceil(Math.max(0, ms) / least) * least;
  return units.map(unit => {
    const count = Math.floor(rest / span[unit]);
    rest -= count * span[unit];
    return { unit, count };
  });
}

export function Countdown({
  target, timeZone, units = order, size = "large", label = "Time remaining", completeLabel = "Live now",
  onComplete, clock = Date.now, className, ref
}: CountdownProps) {
  const calm = !!useReducedMotion();
  const end = countdownEpoch(target, timeZone);
  const [now, setNow] = useState<number | null>(null);
  const [spoken, setSpoken] = useState("");
  const read = useRef(clock), finish = useRef(onComplete);
  read.current = clock;
  finish.current = onComplete;

  // Each tick asks the clock and sleeps until the next whole second before the target, so error never adds up.
  useEffect(() => {
    let timer = 0, before: number | null = null;
    function tick() {
      window.clearTimeout(timer);
      const at = read.current(), left = end - at;
      setNow(at);
      if (before !== null && before > 6e4 && left <= 6e4 && left > 0) setSpoken("One minute left");
      if (!(left > 0)) {
        if (before !== null && before > 0) { setSpoken("complete"); finish.current?.(); }
        before = left;
        return;
      }
      before = left;
      timer = window.setTimeout(tick, left % 1000 || 1000);
    }
    tick();
    const wake = () => { if (document.visibilityState === "visible" && !(before !== null && before <= 0)) tick(); };
    document.addEventListener("visibilitychange", wake);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", wake); };
  }, [end]);

  const chosen = order.filter(unit => units.includes(unit));
  const pending = now === null || Number.isNaN(end);
  const left = pending ? 0 : end - now;
  const complete = !pending && left <= 0;

  // The box follows its content into the completed label: the pill in width, the large clock in height.
  const box = useRef<HTMLDivElement>(null);
  const was = useRef<{ complete: boolean; size: number } | null>(null);
  useIsoLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const side = size === "compact" ? "width" : "height", from = was.current;
    const to = side === "width" ? node.offsetWidth : node.offsetHeight;
    was.current = { complete, size: to };
    if (!from || from.complete === complete || from.size === to || calm || !node.animate) return;
    node.animate([{ [side]: from.size + "px" }, { [side]: to + "px" }], { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" });
  });

  const parts = split(left, chosen.length ? chosen : order);
  const words = parts.filter(part => part.count > 0 && (part.unit !== "seconds" || left < 6e4)).map(part => plural(part.count, part.unit));

  return (
    <div ref={mergeRefs(ref, box)} role="timer" aria-label={label} className={cx(css.root, css[size], className)}
      data-complete={complete || undefined} data-pending={pending || undefined}>
      {!complete && !pending && <VisuallyHidden>{words.join(", ") || "Less than a minute"}</VisuallyHidden>}
      <VisuallyHidden role="status">
        {spoken === "complete" ? (typeof completeLabel === "string" ? completeLabel : "Complete") : spoken}
      </VisuallyHidden>
      <AnimatePresence mode="popLayout" initial={false}>
        {complete ? (
          <motion.span key="done" className={css.done}
            initial={{ opacity: 0, scale: calm ? 1 : .96 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: calm ? 0 : .28, ease: [.16, 1, .3, 1] }}>
            <i className={css.live} aria-hidden="true" />{completeLabel}
          </motion.span>
        ) : (
          <motion.span key="run" className={css.units} aria-hidden="true"
            exit={{ opacity: 0, scale: calm ? 1 : .96 }} transition={{ duration: calm ? 0 : .18 }}>
            {parts.map(({ unit, count }, index) => (
              <span key={unit} className={css.group}>
                {size === "large" && index > 0 && <span className={css.colon}>:</span>}
                <span className={css.cell}>
                  <CountdownDigits className={css.number} direction="down" tens={index === 0 ? undefined : unit === "hours" ? 3 : 6}
                    value={size === "compact" && index === 0 ? String(count) : String(count).padStart(2, "0")} />
                  <span className={css.name}>{size === "large" ? unit : unit[0]}</span>
                </span>
              </span>
            ))}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Countdown;
