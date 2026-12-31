/* UIFrame. MIT licence. */
"use client";

import { useRef, type ReactNode } from "react";
import { clamp } from "./chartMath";
import { toneStyle } from "./chartParts";
import { cx, useIsoLayoutEffect } from "./core";
import css from "./ChartTooltip.module.css";

export type ChartTooltipRow = {
  key: string;
  label: ReactNode;
  value: ReactNode;
  /** Colour of the mark beside the label. Leave it out for a row without a mark. */
  color?: string;
  dashed?: boolean;
  /** Brings the row forward: the series being read, or a total. */
  strong?: boolean;
};

export type ChartTooltipProps = {
  open: boolean;
  /** The point being read, in pixels inside the nearest positioned ancestor. */
  x: number;
  y: number;
  title?: ReactNode;
  rows?: readonly ChartTooltipRow[];
  note?: ReactNode;
  /** "beside" sits right of the point and swaps sides near the edge; "above" sits over it, or under it when there is no room. */
  placement?: "beside" | "above";
  className?: string;
};

/** The one floating reading of the charts. It follows the pointer or the keyboard cursor and never leaves the plot sideways.
 *  It is hidden from assistive technology, so the chart must announce the same reading itself. */
export function ChartTooltip(props: ChartTooltipProps) {
  const node = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);
  const last = useRef(props);
  if (props.open) last.current = props;
  // Keeps the last reading while it fades out.
  const { x, y, title, rows, note, placement = "beside" } = last.current;
  const { open, className } = props;

  useIsoLayoutEffect(() => {
    const tip = node.current, host = tip?.offsetParent as HTMLElement | null;
    if (!tip || !host || !open) { wasOpen.current = open; return; }
    const width = tip.offsetWidth, height = tip.offsetHeight, gap = 12;
    let left: number, top: number;
    if (placement === "above") {
      left = x - width / 2;
      top = y - height - gap;
      // Over the top edge of the chart is fine; off the top of the screen is not.
      if (host.getBoundingClientRect().top + top < 4) top = y + gap;
    } else {
      left = x + gap + width > host.clientWidth && x - gap - width >= 0 ? x - gap - width : x + gap;
      top = clamp(y - height / 2, 0, Math.max(0, host.clientHeight - height));
    }
    left = clamp(left, 0, Math.max(0, host.clientWidth - width));
    // A fresh reading appears in place; after that it glides.
    if (!wasOpen.current) tip.style.transitionProperty = "opacity";
    tip.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
    if (!wasOpen.current) { void tip.offsetWidth; tip.style.transitionProperty = ""; }
    wasOpen.current = true;
  });

  return (
    <div ref={node} className={cx(css.tip, className)} data-open={open || undefined} aria-hidden="true">
      {title != null && <p className={css.title}>{title}</p>}
      {rows?.map(row => (
        <p key={row.key} className={css.row} data-strong={row.strong || undefined}>
          {row.color && <span className={css.mark} data-dashed={row.dashed || undefined} style={toneStyle(row.color)} />}
          <span className={css.label}>{row.label}</span>
          <span className={css.value}>{row.value}</span>
        </p>
      ))}
      {note != null && <p className={css.note}>{note}</p>}
    </div>
  );
}

export default ChartTooltip;
