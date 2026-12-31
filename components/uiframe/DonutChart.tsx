/* UIFrame. MIT licence. */
"use client";

import { useInView } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatNumber, formatShare, onCircle, ringPath, sum, withUnit } from "./chartMath";
import { chart, ChartTable, seriesColor, toneStyle, useMorph, useWidth, type Shapes } from "./chartParts";
import { cx, useControllable, useRoving, VisuallyHidden } from "./core";
import { CountdownDigits } from "./CountdownDigits";
import css from "./DonutChart.module.css";

export type DonutChartDatum = { key: string; label: string; value: number; /** A tone name or any CSS colour. */ color?: string };

export type DonutChartProps = {
  /** Parts of the whole. Values of zero or less are left out. */
  data: readonly DonutChartDatum[];
  /** What the whole is, such as "Visits by source". */
  label: string;
  unit?: string;
  formatValue?: (value: number) => string;
  /** Centre label at rest, above the total. */
  totalLabel?: string;
  /** Widest the ring gets, in pixels. */
  size?: number;
  thickness?: number;
  /** Parts below this share join one grouped segment, when at least two would. */
  groupBelow?: number;
  /** Most segments drawn, counting the grouped one. */
  maxSegments?: number;
  otherLabel?: string;
  /** The pinned segment. Hover and focus preview others without changing it. */
  activeKey?: string | null;
  defaultActiveKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  hiddenKeys?: string[];
  defaultHiddenKeys?: string[];
  onHiddenKeysChange?: (keys: string[]) => void;
  /** What a legend row does: show and hide its segment, or pin it. */
  legendAction?: "toggle" | "select";
  legend?: boolean;
  emptyLabel?: string;
  className?: string;
};

type Part = DonutChartDatum & { members?: DonutChartDatum[]; tone: string };
const otherKey = "~other";

export function DonutChart({
  data, label, unit = "", formatValue = value => formatNumber(value), totalLabel = "Total", size = 208, thickness = 26, groupBelow = .04, maxSegments = 6,
  otherLabel = "Other", activeKey, defaultActiveKey = null, onActiveChange, hiddenKeys, defaultHiddenKeys = [], onHiddenKeysChange,
  legendAction = "toggle", legend = true, emptyLabel = "No data yet", className
}: DonutChartProps) {
  const ring = useRef<HTMLDivElement>(null);
  const width = useWidth(ring);
  const seen = useInView(ring, { once: true, amount: .4 });
  const [pinned, setPinned] = useControllable<string | null>(activeKey, defaultActiveKey, onActiveChange);
  const [hidden, setHidden] = useControllable(hiddenKeys, defaultHiddenKeys, onHiddenKeysChange);
  const [preview, setPreview] = useState<string | null>(null);
  const [stop, setStop] = useState(0);
  const [news, setNews] = useState("");
  const touched = useRef(false);

  const real = data.filter(item => item.value > 0), whole = sum(real.map(item => item.value));
  const ranked = [...real].sort((a, b) => b.value - a.value);
  const small = new Set(ranked.filter(item => item.value / whole < groupBelow).map(item => item.key));
  if (small.size < 2) small.clear();
  // Fold the smallest parts in until the ring holds no more than it should.
  while (real.length - small.size + (small.size ? 1 : 0) > Math.max(2, maxSegments)) {
    const next = ranked.filter(item => !small.has(item.key)).pop();
    if (!next) break;
    small.add(next.key);
  }
  const members = real.filter(item => small.has(item.key));
  const parts: Part[] = real.filter(item => !small.has(item.key)).map((item, i) => ({ ...item, tone: seriesColor(i, item.color) }));
  if (members.length) parts.push({ key: otherKey, label: otherLabel, value: sum(members.map(item => item.value)), members, tone: "color-mix(in oklab, var(--uf-ink-3) 72%, var(--uf-surface))" });

  const shownParts = parts.filter(part => !hidden.includes(part.key));
  const total = sum(shownParts.map(part => part.value));
  const target: Shapes = {};
  let turn = 0;
  for (const part of parts) {
    const share = hidden.includes(part.key) || !total ? 0 : part.value / total;
    target[part.key] = [turn, turn + share];
    turn += share;
  }
  const morph = useMorph(target, {
    ready: seen, duration: seen && !touched.current ? .9 : .5,
    // At first every segment waits at twelve o'clock; later a new one opens where it belongs.
    enter: (_key, goal, before) => before && touched.current ? [goal[0], goal[0]] : [0, 0]
  });
  useEffect(() => {
    if (!seen) return;
    const done = setTimeout(() => { touched.current = true; }, 900);
    return () => clearTimeout(done);
  }, [seen]);

  const activeId = [preview, pinned].find(key => key && shownParts.some(part => part.key === key)) ?? null;
  const active = shownParts.find(part => part.key === activeId);
  const read = (value: number) => withUnit(formatValue(value), unit);
  const share = (part: Part) => total && !hidden.includes(part.key) ? part.value / total : 0;
  const shareText = (part: Part) => { const value = share(part); return value > 0 && value < .01 ? "<1%" : formatShare(value); };

  const centre = size / 2, outer = centre - 5, inner = outer - thickness;
  function partAt(event: PointerEvent) {
    const box = event.currentTarget.getBoundingClientRect(), scale = size / box.width;
    const dx = (event.clientX - box.left) * scale - centre, dy = (event.clientY - box.top) * scale - centre, distance = Math.hypot(dx, dy);
    if (distance < inner - 6 || distance > outer + 6) return null;
    const at = (Math.atan2(dy, dx) / (Math.PI * 2) + 1.25) % 1;
    return shownParts.find(part => at >= target[part.key][0] && at < target[part.key][1])?.key ?? null;
  }
  const pin = (key: string | null) => setPinned(key === pinned ? null : key);

  function press(part: Part) {
    if (legendAction === "select") { pin(part.key); return; }
    const off = hidden.includes(part.key), next = off ? hidden.filter(key => key !== part.key) : [...hidden, part.key];
    touched.current = true;
    setHidden(next);
    setPreview(null);
    setNews(`${part.label} ${off ? "shown" : "hidden"}. ${totalLabel} ${read(sum(parts.filter(item => !next.includes(item.key)).map(item => item.value)))}`);
  }
  const roving = useRoving({ selector: "button", orientation: "both" });

  function ringKeys(event: KeyboardEvent) {
    if (!shownParts.length) return;
    const now = shownParts.findIndex(part => part.key === activeId);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step) setPreview(shownParts[now < 0 ? 0 : (now + step + shownParts.length) % shownParts.length].key);
    else if (event.key === "Enter" || event.key === " ") pin(activeId);
    else if (event.key === "Escape") { setPreview(null); setPinned(null); }
    else return;
    event.preventDefault();
  }

  const face = active
    ? { label: active.label, value: formatValue(active.value), meta: shareText(active) + " of total" }
    : { label: total ? totalLabel : "", value: total ? formatValue(total) : "–", meta: total ? unit : emptyLabel };

  return (
    <figure className={cx(chart.figure, css.root, className)} aria-label={label}>
      <div className={css.body} data-legend={legend || undefined}>
        <div
          ref={ring} className={css.ring} style={{ maxWidth: size }} data-pointing={preview !== null || undefined}
          onPointerMove={event => { if (event.pointerType === "mouse") setPreview(partAt(event)); }}
          onPointerLeave={() => setPreview(null)}
          onClick={event => { const key = partAt(event as unknown as PointerEvent); if (key) pin(key); }}
          {...(legend ? { "aria-hidden": true } : {
            role: "group", tabIndex: 0, "aria-label": `${label}. Use the arrow keys to read each part.`, onKeyDown: ringKeys, onBlur: () => setPreview(null)
          })}
        >
          <svg className={css.svg} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
            {(!total || !seen) && <circle className={css.track} cx={centre} cy={centre} r={(inner + outer) / 2} strokeWidth={thickness} />}
            {parts.map(part => {
              const [from, to] = morph[part.key], away = onCircle(0, 0, part.key === activeId ? 3.5 : 0, (from + to) / 2);
              // A same-coloured stroke rounds the corners, so the shape is drawn that much smaller, plus half the gap.
              return (
                <path
                  key={part.key} className={css.part} d={ringPath(centre, centre, inner, outer, from, to, shownParts.length > 1 ? 4 : 3)}
                  data-dim={(activeId !== null && part.key !== activeId) || undefined}
                  style={toneStyle(part.tone, { translate: `${away.x}px ${away.y}px` })}
                />
              );
            })}
          </svg>
          <div className={css.centre} style={{ width: `${((inner * 2 - 20) / size) * 100}%` }} data-small={(width > 0 && width < 170) || undefined} aria-hidden="true">
            <span className={css.quiet}>{face.label}</span>
            <span className={css.value}><CountdownDigits value={face.value} /></span>
            <span className={css.quiet}>{face.meta}</span>
          </div>
        </div>
        {legend && (
          <ul className={css.legend} aria-label={label} onKeyDown={event => { if (event.key === "Escape" && pinned) { setPinned(null); return; } roving(event); }}>
            {parts.map((part, i) => {
              const off = hidden.includes(part.key);
              return (
                <li key={part.key}>
                  <button
                    type="button" className={css.row} style={toneStyle(part.tone)} tabIndex={i === Math.min(stop, parts.length - 1) ? 0 : -1}
                    data-off={off || undefined} data-active={part.key === activeId || undefined} data-pinned={part.key === pinned || undefined}
                    aria-pressed={legendAction === "select" ? part.key === pinned : !off}
                    aria-label={[part.label, read(part.value), off ? "hidden" : shareText(part), part.members && "includes " + part.members.map(item => item.label).join(", ")].filter(Boolean).join(", ")}
                    onClick={() => press(part)}
                    onPointerEnter={event => { if (event.pointerType === "mouse") setPreview(part.key); }}
                    onPointerLeave={() => setPreview(null)}
                    onFocus={event => { setStop(i); if (event.currentTarget.matches(":focus-visible")) setPreview(part.key); }}
                    onBlur={() => setPreview(null)}
                  >
                    <span className={css.mark} />
                    <span className={css.text}>
                      <span className={css.name}>{part.label}</span>
                      {part.members && <span className={css.members}>{part.members.map(item => item.label).join(", ")}</span>}
                    </span>
                    <span className={css.amount}>{formatValue(part.value)}</span>
                    <span className={css.share}>{off ? "–" : shareText(part)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <VisuallyHidden role="status">{!legend && preview && active ? `${active.label}, ${read(active.value)}, ${shareText(active)}` : news}</VisuallyHidden>
      <ChartTable
        caption={`${label}. ${totalLabel} ${read(whole)}`} head={["Part", "Value", "Share"]}
        rows={real.map(item => ({ key: item.key, cells: [item.label, read(item.value), formatShare(item.value / whole, 1)] }))}
      />
    </figure>
  );
}

export default DonutChart;
