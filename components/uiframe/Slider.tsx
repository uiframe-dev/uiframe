/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx, useControllable } from "./core";
import { SliderDigits } from "./SliderDigits";
import css from "./Slider.module.css";

export type SliderMark = number | { value: number; label?: string };
export type SliderRange = [number, number];
/** Where the thumbs are right now, as 0 to 1 along the track, and which one is held. */
export type SliderLive = { from: number; to: number; held: 0 | 1 | null };

type SliderShared = {
  label: string;
  /** Hides the row above the track. The label still names the thumbs. */
  hideLabel?: boolean;
  min?: number;
  max?: number;
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Default a tenth of the range. */
  largeStep?: number;
  /** Ticks on the track. Labelled ones print under it and can be pressed. */
  marks?: readonly SliderMark[];
  /** Writes the value in the readout, the bubble and aria-valuetext. */
  format?: (value: number) => string;
  showValue?: boolean;
  /** Content before and after the track, such as an icon. */
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Content over the track that shares its press area, such as a chart. */
  above?: (live: SliderLive) => ReactNode;
  /** Adjusts a value when a drag ends, such as moving it to a nearby edge. */
  settle?: (value: number, thumb: 0 | 1) => number;
  disabled?: boolean;
  /** Submits the value with a form, one field per thumb. */
  name?: string;
  className?: string;
};
export type SliderSingleProps = SliderShared & {
  range?: false;
  value?: number;
  defaultValue?: number;
  /** Called on every step while dragging or pressing keys. */
  onChange?: (value: number) => void;
  /** Called once when a drag ends or a key changes the value. Put saves and requests here. */
  onCommit?: (value: number) => void;
};
export type SliderRangeProps = SliderShared & {
  range: true;
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onChange?: (value: SliderRange) => void;
  onCommit?: (value: SliderRange) => void;
  /** Closest the two thumbs may sit, in steps. */
  minGap?: number;
  thumbLabels?: readonly [string, string];
};
export type SliderProps = SliderSingleProps | SliderRangeProps;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
/** Nearest step counted from min, without floating point dust. */
function snap(value: number, min: number, max: number, step: number) {
  const digits = Math.max(0, ...[step, min].map(number => (String(number).split(".")[1] ?? "").length));
  const top = min + Math.floor((max - min) / step + 1e-9) * step;
  const next = min + Math.round((value - min) / step) * step;
  // The maximum stays reachable even when the last step is a short one.
  return Number((next > top || (max > top && value > (top + max) / 2) ? max : Math.max(min, next)).toFixed(Math.min(digits + 2, 12)));
}
/** The value a key asks for, before limits, or null for keys a slider does not own. */
function fromKey(event: KeyboardEvent, value: number, { min, max, step, largeStep }: { min: number; max: number; step: number; largeStep: number }) {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  const size = event.shiftKey ? largeStep : step;
  switch (event.key) {
    case "ArrowRight": case "ArrowUp": return value + size;
    case "ArrowLeft": case "ArrowDown": return value - size;
    case "PageUp": return value + largeStep;
    case "PageDown": return value - largeStep;
    case "Home": return min;
    case "End": return max;
    default: return null;
  }
}
/** Shared by every slider in the kit, so steps, limits and keys behave the same. */
export const sliderMath = { clamp, snap, fromKey };

type Drag = { thumb: 0 | 1 | null; raw: number; grip: number; start: SliderRange; origin: number };

export function Slider(props: SliderProps) {
  const {
    label, hideLabel = false, min = 0, max = 100, step = 1, marks = [], showValue = true, leading, trailing, above, settle,
    disabled = false, name, className, format = String
  } = props;
  const range = props.range === true;
  const span = max - min || 1;
  const largeStep = props.largeStep ?? Math.max(step, snap(min + span / 10, min, max, step) - min);
  const gap = range ? ((props as SliderRangeProps).minGap ?? 0) * step : 0;
  const id = useId();
  const control = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const thumbs = useRef<(HTMLDivElement | null)[]>([]);
  const [value, setValue] = useControllable<number | readonly [number, number]>(
    props.value, props.defaultValue ?? (range ? [min, max] as const : min),
    props.onChange as ((next: number | readonly [number, number]) => void) | undefined
  );
  // One thumb is the upper end of a pair whose lower end never leaves the start.
  const pair: SliderRange = typeof value === "number" ? [min, clamp(value, min, max)] : [clamp(value[0], min, max), clamp(value[1], min, max)];
  const latest = useRef(pair);
  latest.current = pair;
  const [drag, setDrag] = useState<Drag | null>(null);
  const held = useRef<Drag | null>(null);
  const [focused, setFocused] = useState<0 | 1 | null>(null);

  const ratio = (number: number) => (clamp(number, min, max) - min) / span;
  const limits = (thumb: 0 | 1): SliderRange =>
    !range ? [min, max] : thumb === 0 ? [min, Math.max(min, latest.current[1] - gap)] : [Math.min(max, latest.current[0] + gap), max];

  function put(thumb: 0 | 1, next: number) {
    const [low, high] = limits(thumb);
    const to = clamp(next, low, high);
    if (to === latest.current[thumb]) return false;
    latest.current = thumb === 0 ? [to, latest.current[1]] : [latest.current[0], to];
    setValue(range ? latest.current : to);
    return true;
  }
  function commit() {
    if (props.range) props.onCommit?.(latest.current);
    else props.onCommit?.(latest.current[1]);
  }
  function hold(next: Drag | null) { held.current = next; setDrag(next); }

  function at(x: number) {
    const box = rail.current!.getBoundingClientRect();
    return min + ((x - box.left) / (box.width || 1)) * span;
  }
  function press(event: PointerEvent<HTMLDivElement>) {
    if (disabled || held.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    const point = at(event.clientX);
    const grabbed = thumbs.current.findIndex(node => node?.contains(event.target as Node));
    const [from, to] = latest.current;
    let thumb: 0 | 1 | null = 1;
    // Two thumbs in one spot: the first movement decides which of them was meant.
    if (range) thumb = from === to && grabbed >= 0 ? null : grabbed >= 0 ? grabbed as 0 | 1
      : Math.abs(point - from) < Math.abs(point - to) || (from === to && point < from) ? 0 : 1;
    const grip = grabbed >= 0 && thumb !== null ? latest.current[thumb] - point : 0;
    control.current!.setPointerCapture(event.pointerId);
    hold({ thumb, raw: thumb === null ? from : point + grip, grip, start: latest.current, origin: event.clientX });
    if (thumb !== null) {
      thumbs.current[thumb]?.focus({ preventScroll: true });
      put(thumb, snap(point + grip, min, max, step));
    }
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    let now = held.current;
    if (!now) return;
    if (now.thumb === null) {
      const travel = event.clientX - now.origin;
      if (Math.abs(travel) < 2) return;
      now = { ...now, thumb: travel < 0 ? 0 : 1 };
      thumbs.current[now.thumb!]?.focus({ preventScroll: true });
    }
    const thumb = now.thumb!, [low, high] = limits(thumb);
    const raw = clamp(at(event.clientX) + now.grip, low, high);
    hold({ ...now, raw });
    put(thumb, snap(raw, min, max, step));
  }
  function release(cancelled: boolean) {
    const now = held.current;
    if (!now) return;
    hold(null);
    if (now.thumb === null) return;
    // The browser took the gesture to scroll the page: put the value back.
    if (cancelled) { put(now.thumb, now.start[now.thumb]); return; }
    if (settle) put(now.thumb, snap(settle(latest.current[now.thumb], now.thumb), min, max, step));
    if (latest.current[0] !== now.start[0] || latest.current[1] !== now.start[1]) commit();
  }
  function keys(event: KeyboardEvent, thumb: 0 | 1) {
    if (disabled) return;
    const next = fromKey(event, latest.current[thumb], { min, max, step, largeStep });
    if (next === null) return;
    event.preventDefault();
    if (put(thumb, next <= min ? min : next >= max ? max : snap(next, min, max, step))) commit();
  }
  function jump(next: number) {
    if (disabled) return;
    const [from, to] = latest.current;
    const thumb = range && Math.abs(next - from) < Math.abs(next - to) ? 0 : 1;
    if (put(thumb, next)) commit();
  }

  const live = (thumb: 0 | 1) => ratio(drag?.thumb === thumb ? drag.raw : pair[thumb]);
  const from = range ? live(0) : 0, to = live(1);
  const names = range ? (props as SliderRangeProps).thumbLabels ?? [`${label}, minimum`, `${label}, maximum`] : null;
  const list = marks.map(mark => typeof mark === "number" ? { value: mark, label: undefined } : mark);
  const labelled = list.filter(mark => mark.label !== undefined);
  const inside = (number: number) => ratio(number) >= from - 1e-6 && ratio(number) <= to + 1e-6;

  return (
    <div className={cx(css.root, className)} data-dragging={drag ? "" : undefined} data-disabled={disabled || undefined}
      style={{ "--from": from, "--to": to } as CSSProperties}>
      {!hideLabel && (
        <div className={css.header}>
          <span id={`${id}-label`} className={css.label}>{label}</span>
          {showValue && (
            <span className={css.readout} aria-hidden="true">
              {range && <><SliderDigits text={format(pair[0])} /><span className={css.dash}>–</span></>}
              <SliderDigits text={format(pair[1])} />
            </span>
          )}
        </div>
      )}
      <div className={css.body}>
        {leading && <span className={css.leading} aria-hidden="true">{leading}</span>}
        <div ref={control} className={css.control} onPointerDown={press} onPointerMove={move}
          onPointerUp={() => release(false)} onPointerCancel={() => release(true)}>
          {above && <div className={css.above}>{above({ from, to, held: drag?.thumb ?? null })}</div>}
          <div className={css.row}>
            <div ref={rail} className={css.rail}>
              <span className={css.fill} />
              {list.map(mark => (
                <span key={mark.value} className={css.tick} data-on={inside(mark.value) || undefined}
                  style={{ left: `${ratio(mark.value) * 100}%` }} />
              ))}
              {(range ? [0, 1] as const : [1] as const).map(thumb => {
                const [low, high] = limits(thumb);
                return (
                  <div key={thumb} ref={node => { thumbs.current[thumb] = node; }} role="slider" className={css.thumb}
                    tabIndex={disabled ? -1 : 0} data-thumb={thumb} data-held={drag?.thumb === thumb || undefined}
                    aria-label={names ? names[thumb] : hideLabel ? label : undefined}
                    aria-labelledby={!names && !hideLabel ? `${id}-label` : undefined}
                    aria-valuemin={low} aria-valuemax={high} aria-valuenow={pair[thumb]} aria-valuetext={format(pair[thumb])}
                    aria-orientation="horizontal" aria-disabled={disabled || undefined}
                    onKeyDown={event => keys(event, thumb)}
                    onFocus={event => { if (event.currentTarget.matches(":focus-visible")) setFocused(thumb); }}
                    onBlur={() => setFocused(null)}>
                    <span className={css.bubble} aria-hidden="true"
                      data-on={drag?.thumb === thumb || (focused === thumb && !drag) || undefined}>{format(pair[thumb])}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        {trailing && <span className={css.trailing} aria-hidden="true">{trailing}</span>}
        {labelled.length > 0 && (
          <div className={css.marks} aria-hidden="true">
            {labelled.map(mark => (
              <span key={mark.value} className={css.mark} data-on={inside(mark.value) || undefined}
                data-edge={mark.value <= min ? "start" : mark.value >= max ? "end" : undefined}
                style={{ left: `${ratio(mark.value) * 100}%` }} onClick={() => jump(mark.value)}>{mark.label}</span>
            ))}
          </div>
        )}
      </div>
      {name && (range ? pair : [pair[1]]).map((number, index) => (
        <input key={index} type="hidden" name={name} value={number} disabled={disabled} />
      ))}
    </div>
  );
}

export default Slider;
