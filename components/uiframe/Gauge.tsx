/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { arcPath, clamp, formatNumber, onCircle } from "./chartMath";
import { seriesColor, toneStyle, useMorph, type ChartTone } from "./chartParts";
import { cx, VisuallyHidden } from "./core";
import css from "./Gauge.module.css";

export type GaugeBand = { from: number; tone: ChartTone; label: string };

export type GaugeProps = {
  value: number;
  min?: number;
  max?: number;
  /** What is measured. */
  label: string;
  /** Second caption line, such as "360 of 500 GB". */
  detail?: string;
  /** Colour when no band applies. */
  tone?: ChartTone;
  /** Bands by starting value. The highest one reached sets the colour and shows its label. */
  bands?: readonly GaugeBand[];
  /** Number in the middle. Defaults to the share of the range as a percentage. */
  formatValue?: (value: number, share: number) => string;
  /** Small text after the number. Defaults to "%" with the default format. */
  unit?: string;
  /** Widest the ring gets, in pixels. It shrinks with its container. */
  size?: number;
  className?: string;
};

// Three quarters of a circle, open at the bottom. Angles are in turns from twelve o'clock.
const from = -.375, sweep = .75;

export function Gauge({
  value, min = 0, max = 100, label, detail, tone = "accent", bands, formatValue, unit = formatValue ? "" : "%", size = 176, className
}: GaugeProps) {
  const root = useRef<HTMLElement>(null);
  const seen = useInView(root, { once: true, amount: .5 });
  const span = max - min || 1;
  const safe = clamp(value, min, max);
  // The first render is the empty ring the server drew, also when reduced motion lands at once.
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);
  const shown = useMorph({ value: [live ? safe : min] }, { ready: seen, duration: .9, enter: () => [min] }).value[0];
  const sorted = [...(bands ?? [])].sort((a, b) => a.from - b.from);
  const bandAt = (at: number) => sorted.filter(band => at >= band.from).pop();
  // Colour and label change as the ring crosses a threshold, not before.
  const now = bandAt(shown), final = bandAt(safe);
  const text = (at: number) => formatValue ? formatValue(at, (at - min) / span) : formatNumber(((at - min) / span) * 100, { maximumFractionDigits: 0 });
  const share = (shown - min) / span;

  return (
    <figure ref={root} className={cx(css.root, className)} style={toneStyle(seriesColor(0, now?.tone ?? tone))}>
      <div
        className={css.ring} style={{ maxWidth: size }} role="meter" aria-label={label}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={safe}
        aria-valuetext={[text(safe) + unit, final?.label].filter(Boolean).join(", ")}
      >
        <svg className={css.svg} viewBox="0 0 100 88" aria-hidden="true">
          <path className={css.track} d={arcPath(50, 50, 44, from, from + sweep)} />
          <path className={css.arc} data-empty={share <= 0 || undefined} d={arcPath(50, 50, 44, from, from + Math.max(.0005, sweep * share))} />
          {sorted.filter(band => band.from > min && band.from < max).map(band => {
            const turn = from + sweep * ((band.from - min) / span), a = onCircle(50, 50, 41.4, turn), b = onCircle(50, 50, 46.6, turn);
            return <line key={band.from} className={css.notch} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
          })}
        </svg>
        <div className={css.readout} aria-hidden="true">
          <span className={css.number}>{text(shown)}{unit && <span className={css.unit}>{unit}</span>}</span>
          {now && <span className={css.band}>{now.label}</span>}
        </div>
      </div>
      <figcaption className={css.caption}>
        <span className={css.label}>{label}</span>
        {detail && <span className={css.detail}>{detail}</span>}
      </figcaption>
      {sorted.length > 0 && <VisuallyHidden>{"Bands: " + sorted.map(band => `${band.label} from ${band.from}`).join(", ")}</VisuallyHidden>}
    </figure>
  );
}

export default Gauge;
