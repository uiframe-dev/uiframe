/* UIFrame. MIT licence. */
"use client";

import { useId, useSyncExternalStore, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDownRight01Icon, ArrowRight02Icon, ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { VisuallyHidden, cx } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import { Skeleton } from "./Skeleton";
import css from "./MetricCard.module.css";

export type MetricCardDelta = {
  /** Size of the change without a sign, such as "12%" or 4. The arrow and the sign come from `direction`. */
  value: string | number;
  direction: "up" | "down" | "flat";
};
export type MetricCardProps = {
  label: string;
  /** A number is formatted for you; a string is shown as given. */
  value: number | string;
  /** Number formatting, for example { style: "currency", currency: "USD" }. */
  format?: Intl.NumberFormatOptions;
  prefix?: string;
  suffix?: string;
  delta?: MetricCardDelta;
  /** The direction that counts as good news. "neither" keeps the change grey. */
  better?: "up" | "down" | "neither";
  /** What the number is compared with, such as "vs previous 30 days". */
  context?: ReactNode;
  /** Recent values, oldest first, drawn as a small line. Needs at least two. */
  trend?: readonly number[];
  loading?: boolean;
  /** Drops the edge and padding, for use inside another surface. */
  flush?: boolean;
  className?: string;
};

const arrows = { up: ArrowUpRight01Icon, down: ArrowDownRight01Icon, flat: ArrowRight02Icon };
const spoken = { up: "Up", down: "Down", flat: "No change," };
const signs = { up: "+", down: "\u2212", flat: "" };

const never = () => () => {};
/** False on the server and while its HTML is taken over, true from then on. */
const useLive = () => useSyncExternalStore(never, () => true, () => false);

/** Points of the trend in a 100 by 32 box, with 2 units of air so the stroke is never cut. */
function plot(values: readonly number[]): [number, number][] {
  const low = Math.min(...values), high = Math.max(...values), range = high - low;
  return values.map((value, index) => [
    index / (values.length - 1) * 100,
    range ? 29 - (value - low) / range * 26 : 16
  ]);
}

export function MetricCard({
  label, value, format, prefix = "", suffix = "", delta, better = "up", context, trend, loading = false, flush = false, className
}: MetricCardProps) {
  const id = useId();
  const live = useLive();
  const text = prefix + (typeof value === "number" ? value.toLocaleString("en-US", format) : value);
  const tone = !delta || delta.direction === "flat" || better === "neither" ? "even" : delta.direction === better ? "good" : "bad";
  const line = trend && trend.length > 1 ? plot(trend) : null;
  const path = line?.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
  const end = line?.[line.length - 1];

  return (
    <article className={cx(css.card, flush && css.flush, className)} aria-labelledby={id} aria-busy={loading || undefined}>
      <div className={css.top}>
        <h3 className={css.label} id={id}>{label}</h3>
        {delta && !loading && (
          <span className={css.delta} data-tone={tone}>
            <HugeiconsIcon icon={arrows[delta.direction]} size={13} strokeWidth={2} aria-hidden />
            <VisuallyHidden>{spoken[delta.direction]} </VisuallyHidden>
            <span aria-hidden="true">{signs[delta.direction]}</span>{delta.value}
          </span>
        )}
      </div>
      <div className={css.main}>
        <div className={css.figure}>
          {loading ? <Skeleton width={112} height={26} radius={8} /> : (
            <p className={css.value}>
              {/* The digits are drawn differently under reduced motion, which the server cannot know. */}
              {live ? <CountdownDigits value={text} /> : <span className={css.still} aria-hidden="true">{text}</span>}
              {suffix && <small aria-hidden="true">{suffix}</small>}
              <VisuallyHidden>{text}{suffix}</VisuallyHidden>
            </p>
          )}
        </div>
        {line && end && !loading && (
          <span className={css.trend} aria-hidden="true">
            <svg viewBox="0 0 100 32" preserveAspectRatio="none">
              <path className={css.area} d={`${path}L100 32L0 32Z`} />
              <path className={css.line} d={path} vectorEffect="non-scaling-stroke" />
            </svg>
            <i style={{ top: `${end[1] / 32 * 100}%` }} />
          </span>
        )}
      </div>
      {(context || loading) && <div className={css.context}>{loading ? <Skeleton width="60%" height={12} /> : context}</div>}
    </article>
  );
}

export default MetricCard;
