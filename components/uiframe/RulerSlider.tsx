/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, type AnimationPlaybackControls } from "motion/react";
import { cx, useControllable, useReducedMotion } from "./core";
import { sliderMath } from "./Slider";
import { SliderDigits } from "./SliderDigits";
import css from "./RulerSlider.module.css";

export type RulerSliderProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  /** Called whenever a tick passes the needle, also while the tape coasts. */
  onChange?: (value: number) => void;
  /** Called once when the tape comes to rest. */
  onCommit?: (value: number) => void;
  min?: number;
  max?: number;
  /** Value of one small tick. */
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Default one labelled tick. */
  largeStep?: number;
  /** Small ticks from one labelled tick to the next. */
  majorEvery?: number;
  /** Pixels between small ticks. Wider is finer. */
  spacing?: number;
  format?: (value: number) => string;
  /** Shown after the readout and spoken with the value. */
  unit?: string;
  disabled?: boolean;
  name?: string;
  className?: string;
};

export function RulerSlider({
  label, value: given, defaultValue, onChange, onCommit, min = 0, max = 100, step = 1, largeStep, majorEvery = 10, spacing = 10,
  format, unit, disabled = false, name, className
}: RulerSliderProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const [current, setValue] = useControllable(given, defaultValue ?? min, onChange);
  const value = sliderMath.clamp(current, min, max);
  const latest = useRef(value);
  latest.current = value;
  const view = useRef<HTMLDivElement>(null);
  const placeOf = (number: number) => ((min - number) / step) * spacing;
  const far = placeOf(max);
  const x = useMotionValue(placeOf(value));
  const running = useRef<AnimationPlaybackControls | null>(null);
  const busy = useRef(false);
  const rested = useRef(value);
  const drag = useRef<{ x: number; tape: number; moved: boolean; samples: { x: number; time: number }[] } | null>(null);
  const [dragging, setDragging] = useState(false);
  const digits = Math.max(0, ...[step, min].map(number => (String(number).split(".")[1] ?? "").length));
  const write = format ?? ((number: number) => number.toFixed(digits));

  const under = (tape: number) => sliderMath.snap(min - (tape / spacing) * step, min, max, step);
  useMotionValueEvent(x, "change", tape => {
    if (!busy.current) return;
    const next = under(tape);
    if (next === latest.current) return;
    latest.current = next;
    setValue(next);
  });
  function rest() {
    busy.current = false;
    if (latest.current === rested.current) return;
    rested.current = latest.current;
    onCommit?.(latest.current);
  }
  /** Moves the tape to a value, keeping any speed it already has. */
  function glide(target: number, velocity = x.getVelocity()) {
    running.current?.stop();
    busy.current = true;
    const place = placeOf(target);
    if (reduced) { x.set(place); rest(); return; }
    const reach = Math.abs(place - x.get());
    running.current = animate(x, place, {
      type: "spring", velocity, stiffness: reach > 240 ? 70 : 210, damping: reach > 240 ? 17 : 29, restDelta: .3, restSpeed: 6,
      onComplete: () => { if (!drag.current) rest(); }
    });
  }

  // A value set from outside moves the tape without reporting it back.
  useEffect(() => {
    if (busy.current || Math.abs(x.get() - placeOf(value)) < .5) return;
    rested.current = value;
    running.current?.stop();
    running.current = animate(x, placeOf(value), reduced ? { duration: 0 } : { type: "spring", stiffness: 210, damping: 29 });
  }, [value, min, max, step, spacing]);
  useEffect(() => () => running.current?.stop(), []);

  const confine = (tape: number) => {
    const past = tape > 0 ? tape : tape < far ? tape - far : 0;
    if (!past) return tape;
    return (past > 0 ? 0 : far) + (reduced ? 0 : Math.sign(past) * 60 * (1 - 1 / ((Math.abs(past) * .5) / 60 + 1)));
  };

  function press(event: PointerEvent<HTMLDivElement>) {
    if (disabled || drag.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    running.current?.stop();
    busy.current = true;
    drag.current = { x: event.clientX, tape: x.get(), moved: false, samples: [{ x: event.clientX, time: event.timeStamp }] };
    setDragging(true);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const now = drag.current;
    if (!now) return;
    const travel = event.clientX - now.x;
    if (Math.abs(travel) >= 4) now.moved = true;
    if (!now.moved) return;
    now.samples = [...now.samples.filter(sample => event.timeStamp - sample.time < 90), { x: event.clientX, time: event.timeStamp }];
    x.set(confine(now.tape + travel));
  }
  function release(event: PointerEvent<HTMLDivElement>) {
    const now = drag.current;
    if (!now) return;
    drag.current = null;
    setDragging(false);
    if (!now.moved) {
      // A tap brings the tick under the finger to the needle.
      const box = view.current!.getBoundingClientRect();
      glide(event.type === "pointercancel" ? under(x.get()) : under(x.get() - (event.clientX - box.left - box.width / 2)));
      return;
    }
    const first = now.samples[0], last = now.samples[now.samples.length - 1];
    const recent = event.timeStamp - last.time < 60 && last.time > first.time;
    const speed = recent ? ((last.x - first.x) / (last.time - first.time)) * 1000 : 0;
    glide(under(x.get() + (reduced ? 0 : speed * .28)), speed);
  }
  function keys(event: KeyboardEvent) {
    if (disabled) return;
    const target = sliderMath.fromKey(event, latest.current, { min, max, step, largeStep: largeStep ?? step * majorEvery });
    if (target === null) return;
    event.preventDefault();
    const next = sliderMath.snap(sliderMath.clamp(target, min, max), min, max, step);
    // The value answers the key at once; the tape follows it.
    if (next !== latest.current) { latest.current = next; setValue(next); rested.current = next; onCommit?.(next); }
    busy.current = false;
    running.current?.stop();
    running.current = animate(x, placeOf(next), reduced ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 34 });
  }

  // Sideways scrolling moves the tape. React attaches wheel passively, so this listener is added by hand.
  const wheel = useRef<(event: WheelEvent) => void>(() => {});
  const calm = useRef(0);
  wheel.current = event => {
    if (disabled || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    running.current?.stop();
    busy.current = true;
    x.set(sliderMath.clamp(x.get() - event.deltaX, far, 0));
    window.clearTimeout(calm.current);
    calm.current = window.setTimeout(() => glide(under(x.get()), 0), 120);
  };
  useEffect(() => {
    const node = view.current;
    const listen = (event: WheelEvent) => wheel.current(event);
    node?.addEventListener("wheel", listen, { passive: false });
    return () => { node?.removeEventListener("wheel", listen); window.clearTimeout(calm.current); };
  }, []);

  const majors = useMemo(() => {
    const list: number[] = [];
    for (let index = 0; index * majorEvery * step <= max - min + 1e-9; index++) list.push(Number((min + index * majorEvery * step).toFixed(digits)));
    return list;
  }, [min, max, step, majorEvery, digits]);

  return (
    <div className={cx(css.root, className)} data-disabled={disabled || undefined} data-dragging={dragging || undefined}
      style={{ "--spacing": `${spacing}px`, "--major": `${spacing * majorEvery}px`, "--length": `${-far + 1}px` } as CSSProperties}>
      <span id={`${id}-label`} className={css.label}>{label}</span>
      <span className={css.readout} aria-hidden="true">
        <SliderDigits text={write(value)} />
        {unit && <span className={css.unit}>{unit}</span>}
      </span>
      <div ref={view} role="slider" className={css.view} tabIndex={disabled ? -1 : 0} aria-labelledby={`${id}-label`}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} aria-valuetext={unit ? `${write(value)} ${unit}` : write(value)}
        aria-orientation="horizontal" aria-disabled={disabled || undefined}
        onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onKeyDown={keys}>
        <div className={css.fade}>
          <motion.div className={css.tape} style={{ x }}>
            <span className={css.ticks} />
            {majors.map(major => (
              <span key={major} className={css.major} style={{ left: `${-placeOf(major)}px` }}><span>{write(major)}</span></span>
            ))}
          </motion.div>
        </div>
        <span className={css.needle} />
      </div>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
    </div>
  );
}

export default RulerSlider;
