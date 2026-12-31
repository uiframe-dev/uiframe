/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { animate, motion, useMotionValue, useSpring, useTransform, useVelocity, type AnimationPlaybackControls } from "motion/react";
import { cx, useControllable, useReducedMotion } from "./core";
import { sliderMath, type SliderMark } from "./Slider";
import { SliderDigits } from "./SliderDigits";
import css from "./ElasticSlider.module.css";

export type ElasticSliderProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  /** Called on every step while dragging or pressing keys. */
  onChange?: (value: number) => void;
  /** Called once when a drag ends, a key changes the value or a mark is pressed. */
  onCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Default a tenth of the range. */
  largeStep?: number;
  /** Detents. A dragged thumb clicks into each one and holds for a few pixels. */
  marks?: readonly SliderMark[];
  format?: (value: number) => string;
  showValue?: boolean;
  /** Icons at the ends. They are pushed outward when the track is pulled past them. */
  leading?: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
  name?: string;
  className?: string;
};

const hold = 7; // px a detent keeps the thumb
const give = 26; // px the track can stretch at most
/** The further past the end, the harder it pulls back. */
const rubber = (past: number) => Math.sign(past) * give * (1 - 1 / ((Math.abs(past) * .5) / give + 1));
const recoil = { type: "spring", stiffness: 420, damping: 24 } as const;

export function ElasticSlider({
  label, value: given, defaultValue, onChange, onCommit, min = 0, max = 100, step = 1, marks = [], format = String,
  showValue = true, leading, trailing, disabled = false, name, className, ...rest
}: ElasticSliderProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const span = max - min || 1;
  const largeStep = rest.largeStep ?? Math.max(step, sliderMath.snap(min + span / 10, min, max, step) - min);
  const [current, setValue] = useControllable(given, defaultValue ?? min, onChange);
  const value = sliderMath.clamp(current, min, max);
  const latest = useRef(value);
  latest.current = value;
  const control = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const held = useRef<{ grip: number; start: number; detent: number | null } | null>(null);
  const [raw, setRaw] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const [struck, setStruck] = useState<number | null>(null);

  const pull = useMotionValue(0);
  const travel = useMotionValue(0);
  const running = useRef<AnimationPlaybackControls | null>(null);
  const [width, setWidth] = useState(1);
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const watch = new ResizeObserver(() => setWidth(node.clientWidth || 1));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const start = useTransform(pull, past => Math.min(0, past));
  const end = useTransform(pull, past => Math.max(0, past));
  const right = useTransform(end, past => -past);
  const squash = useTransform(pull, past => 1 - Math.abs(past) / give * .28);
  // The tag trails the thumb and leans with its speed.
  const lean = useSpring(useTransform(useVelocity(travel), [-1400, 0, 1400], [16, 0, -16], { clamp: true }), { stiffness: 260, damping: 14 });

  const list = marks.map(mark => typeof mark === "number" ? { value: mark, label: undefined } : mark);
  const labelled = list.filter(mark => mark.label !== undefined);
  const ratio = (number: number) => (sliderMath.clamp(number, min, max) - min) / span;

  function put(next: number) {
    const to = sliderMath.clamp(next, min, max);
    if (to === latest.current) return false;
    latest.current = to;
    setValue(to);
    return true;
  }
  function stretch(past: number) {
    running.current?.stop();
    pull.set(reduced ? 0 : rubber(past));
  }
  function follow(x: number) {
    const now = held.current!, box = rail.current!.getBoundingClientRect();
    // The rail's own box moves while it is stretched, so measure from the control that does not.
    const left = control.current!.getBoundingClientRect().left + (control.current!.clientWidth - rail.current!.offsetWidth) / 2;
    const size = rail.current!.offsetWidth || box.width || 1;
    const point = x - left + now.grip;
    let place = min + (point / size) * span;
    const detent = list.find(mark => Math.abs((mark.value - place) / span) * size <= hold)?.value ?? null;
    if (detent !== null) {
      place = detent;
      if (now.detent !== detent) {
        setStruck(detent);
        if (latest.current !== detent) navigator.vibrate?.(8);
      }
    }
    now.detent = detent;
    stretch(point < 0 ? point : point > size ? point - size : 0);
    travel.set(point);
    setRaw(sliderMath.clamp(place, min, max));
    put(detent ?? sliderMath.snap(place, min, max, step));
  }
  function press(event: PointerEvent<HTMLDivElement>) {
    if (disabled || held.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.preventDefault();
    control.current!.setPointerCapture(event.pointerId);
    const box = thumb.current!.getBoundingClientRect();
    const grip = thumb.current!.contains(event.target as Node) ? box.left + box.width / 2 - event.clientX : 0;
    held.current = { grip, start: latest.current, detent: list.find(mark => mark.value === latest.current)?.value ?? null };
    travel.jump(event.clientX);
    thumb.current!.focus({ preventScroll: true });
    follow(event.clientX);
  }
  function release(cancelled: boolean) {
    const now = held.current;
    if (!now) return;
    held.current = null;
    setRaw(null);
    setStruck(null);
    running.current = animate(pull, 0, reduced ? { duration: 0 } : recoil);
    if (cancelled) put(now.start);
    else if (latest.current !== now.start) onCommit?.(latest.current);
  }
  function keys(event: KeyboardEvent) {
    if (disabled) return;
    const next = sliderMath.fromKey(event, latest.current, { min, max, step, largeStep });
    if (next === null) return;
    event.preventDefault();
    if (put(next <= min ? min : next >= max ? max : sliderMath.snap(next, min, max, step))) { onCommit?.(latest.current); return; }
    // Already at the end: the track strains toward the key and springs back.
    if (reduced) return;
    running.current?.stop();
    running.current = animate(pull, 0, { ...recoil, velocity: (latest.current === max ? 1 : -1) * 260 });
  }

  const dragging = raw !== null;
  const tagged = dragging || focused;
  const at = ratio(raw ?? value);
  return (
    <div className={cx(css.root, className)} data-dragging={dragging || undefined} data-tagged={tagged || undefined}
      data-disabled={disabled || undefined} style={{ "--at": at } as CSSProperties}>
      <div className={css.header}>
        <span id={`${id}-label`} className={css.label}>{label}</span>
        {showValue && <SliderDigits text={format(value)} className={css.readout} />}
      </div>
      <div className={css.body}>
        {leading && <motion.span className={css.leading} aria-hidden="true" style={{ x: start }}>{leading}</motion.span>}
        <div ref={control} className={css.control} onPointerDown={press}
          onPointerMove={event => { if (held.current) follow(event.clientX); }}
          onPointerUp={() => release(false)} onPointerCancel={() => release(true)}>
          <div ref={rail} className={css.rail}>
            <motion.span className={css.band} style={{ left: start, right, scaleY: squash }}><span className={css.fill} /></motion.span>
            {list.map(mark => (
              <span key={mark.value} className={css.tick} data-on={ratio(mark.value) <= at + 1e-6 || undefined}
                data-struck={struck === mark.value || undefined} style={{ left: `${ratio(mark.value) * 100}%` }} />
            ))}
            <motion.div className={css.carrier} style={{ x: pull }}>
              <div ref={thumb} role="slider" className={css.thumb} tabIndex={disabled ? -1 : 0} aria-labelledby={`${id}-label`}
                aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={format(value)}
                aria-orientation="horizontal" aria-disabled={disabled || undefined} onKeyDown={keys}
                onFocus={event => setFocused(event.currentTarget.matches(":focus-visible"))} onBlur={() => setFocused(false)} />
              <span className={css.hanger} style={{ "--rail-width": `${width}px` } as CSSProperties} aria-hidden="true">
                <motion.span className={css.tag} style={{ rotate: reduced ? 0 : lean }}>{format(value)}</motion.span>
              </span>
            </motion.div>
          </div>
        </div>
        {trailing && <motion.span className={css.trailing} aria-hidden="true" style={{ x: end }}>{trailing}</motion.span>}
        {labelled.length > 0 && (
          <div className={css.marks} aria-hidden="true">
            {labelled.map(mark => (
              <span key={mark.value} className={css.mark} data-on={mark.value === value || undefined}
                data-edge={mark.value <= min ? "start" : mark.value >= max ? "end" : undefined}
                style={{ left: `${ratio(mark.value) * 100}%` }}
                onClick={() => { if (!disabled && put(mark.value)) onCommit?.(latest.current); }}>{mark.label}</span>
            ))}
          </div>
        )}
      </div>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
}

export default ElasticSlider;
