/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, AlertCircleIcon } from "@hugeicons/core-free-icons";
import { VisuallyHidden, cx, glyph, springs, useRoving, useReducedMotion } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./UsageMeter.module.css";

export type UsageMeterSegment = { id: string; label: string; value: number };
export type UsageMeterProps = {
  /** What is measured, such as "Workspace storage". */
  label: string;
  /** What fills the allowance, strongest colour first. Up to four stay easy to tell apart. */
  segments: readonly UsageMeterSegment[];
  limit: number;
  unit?: string;
  decimals?: number;
  /** Share of the limit from which the meter warns. */
  warnAt?: number;
  freeLabel?: string;
  overLabel?: string;
  className?: string;
};

/** Diagonal strokes, a sign for "over" that survives without colour. */
function Hatch() {
  const id = useId();
  return (
    <svg className={css.hatch} aria-hidden="true">
      <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M1.5 0V6" />
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function UsageMeter({
  label, segments, limit, unit = "", decimals = 1, warnAt = .9, freeLabel = "Free", overLabel = "Over limit", className
}: UsageMeterProps) {
  const calm = !!useReducedMotion();
  const id = useId();
  const [pinned, setPinned] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [stop, setStop] = useState(0);
  const roving = useRoving({ selector: "button", orientation: "both" });

  const write = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: decimals });
  const withUnit = (value: number) => write(value) + (unit && ` ${unit}`);
  const clean = segments.map(segment => ({ ...segment, value: Math.max(0, segment.value) }));
  const used = clean.reduce((sum, segment) => sum + segment.value, 0);
  const over = Math.max(0, used - limit), free = Math.max(0, limit - used);
  const scale = Math.max(limit, used) || 1;
  const status = over > 0 ? "over" : used >= limit * warnAt ? "near" : "ok";
  const percent = limit > 0 ? Math.floor(used / limit * 100) : 0;
  const message = status === "over" ? `${withUnit(over)} over` : status === "near" ? (free ? "Almost full" : "Full") : `${percent}% used`;

  const legend = [
    ...clean.map((segment, index) => ({ ...segment, tone: String(Math.min(index, 3)) })),
    over ? { id: "over", label: overLabel, value: over, tone: "over" } : { id: "free", label: freeLabel, value: free, tone: "free" }
  ];
  const asked = preview ?? pinned;
  const active = legend.find(item => item.id === asked);
  const shown = active?.value ?? used;
  const caption = active
    ? active.label
    : `of ${withUnit(limit)} used`;

  // Only a change of status is worth interrupting for, not every new number.
  const told = useRef(status);
  const [spoken, setSpoken] = useState("");
  useEffect(() => {
    if (told.current === status) return;
    told.current = status;
    setSpoken(status === "ok" ? `${label} is back within its limit` : status === "near" ? `${label} is almost full` : `${label} is over its limit`);
  }, [status, label]);

  let start = 0;
  const bars = clean.map((segment, index) => {
    const bar = { ...segment, tone: String(Math.min(index, 3)), left: start / scale * 100, width: segment.value / scale * 100 };
    start += segment.value;
    return bar;
  });
  const move = calm ? { duration: 0 } : springs.settle;
  const point = (key: string) => ({
    onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType === "mouse") setPreview(key); },
    onPointerLeave: () => setPreview(null)
  });
  const dim = (key: string) => active && active.id !== key ? "dim" : active ? "on" : undefined;
  const edge = limit / scale * 100;

  return (
    <div className={cx(css.root, className)} role="group" aria-labelledby={id}
      onKeyDown={event => { if (event.key === "Escape" && pinned) { event.preventDefault(); event.stopPropagation(); setPinned(null); } }}>
      <div className={css.top}>
        <div className={css.title} id={id}>{label}</div>
        <span className={css.status} data-status={status}>
          {status !== "ok" && <HugeiconsIcon icon={status === "over" ? AlertCircleIcon : Alert02Icon} {...glyph} size={14} />}
          {message}
        </span>
      </div>

      <p className={css.total}>
        <span className={css.amount}><CountdownDigits value={write(shown)} />{unit && <small aria-hidden="true">{unit}</small>}</span>
        <span className={css.caption} aria-hidden="true">{caption}</span>
        <VisuallyHidden>{withUnit(used)} of {withUnit(limit)} used</VisuallyHidden>
      </p>

      <div className={css.bar} role="img"
        aria-label={`${clean.map(segment => `${segment.label} ${withUnit(segment.value)}`).join(", ")}, ${over ? overLabel : freeLabel} ${withUnit(over || free)}`}>
        <div className={css.track}>
          {bars.map(bar => (
            <motion.span key={bar.id} className={css.segment} data-tone={bar.tone} data-focus={dim(bar.id)} {...point(bar.id)}
              onClick={() => setPinned(now => now === bar.id ? null : bar.id)}
              initial={calm ? false : { left: "0%", width: "0%" }} animate={{ left: `${bar.left}%`, width: `${bar.width}%` }} transition={move} />
          ))}
          {over > 0 && <span className={css.over} data-focus={dim("over")} style={{ "--from": `${edge}%` } as CSSProperties} {...point("over")}
            onClick={() => setPinned(now => now === "over" ? null : "over")}><Hatch /></span>}
        </div>
        {over > 0 && <span className={css.limit} style={{ "--from": `${edge}%` } as CSSProperties} />}
      </div>

      <div className={css.legend} role="group" aria-label="Breakdown" onKeyDown={roving}>
        {legend.map((item, index) => (
          <button key={item.id} type="button" className={css.item} aria-label={`${item.label}, ${withUnit(item.value)}`} aria-pressed={pinned === item.id} data-focus={dim(item.id)}
            tabIndex={index === Math.min(stop, legend.length - 1) ? 0 : -1}
            onFocus={event => { setStop(index); if (event.currentTarget.matches(":focus-visible")) setPreview(item.id); }}
            onBlur={() => setPreview(null)} {...point(item.id)}
            onClick={() => setPinned(now => now === item.id ? null : item.id)}>
            <span className={css.key}><i data-tone={item.tone} aria-hidden="true">{item.tone === "over" && <Hatch />}</i>{item.label}</span>
            <span className={css.figure}>{write(item.value)}{unit && <small> {unit}</small>}</span>
          </button>
        ))}
      </div>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
    </div>
  );
}

export default UsageMeter;
