/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useRef, useState,
  type KeyboardEvent, type PointerEvent, type ReactNode, type Ref
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { cx, glyph, mergeRefs, springs, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import { Field } from "./Field";
import { NumberFieldDigits } from "./NumberFieldDigits";
import css from "./NumberField.module.css";

export type NumberFieldAffix = string | ((value: number) => string);
export type NumberFieldProps = {
  label: string;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Distance for Page Up, Page Down and Shift with an arrow. Ten steps by default. */
  largeStep?: number;
  /** Text before the number, such as "$". */
  prefix?: NumberFieldAffix;
  /** Text after the number. A function can agree with it: n => n === 1 ? " seat" : " seats". */
  suffix?: NumberFieldAffix;
  /** Lets people drag the label sideways to change the value. */
  scrub?: boolean;
  /** Fixed by default so server and client print the same digits. */
  locale?: string;
  format?: Pick<Intl.NumberFormatOptions, "minimumFractionDigits" | "maximumFractionDigits" | "useGrouping">;
  size?: "sm" | "md" | "lg";
  /** Says which limit was met beside the control. On by default. */
  limitNote?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the plain number for form submission. */
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

type Edge = "min" | "max";
const decimalsOf = (n: number) => {
  const [base, power] = String(n).split("e-");
  return (base.split(".")[1]?.length ?? 0) + Number(power ?? 0);
};
const affix = (part: NumberFieldAffix | undefined, value: number) => typeof part === "function" ? part(value) : part ?? "";

export function NumberField({
  label, value, defaultValue = 0, onChange, min = 0, max = Number.MAX_SAFE_INTEGER, step = 1, largeStep = step * 10,
  prefix, suffix, scrub = false, locale = "en-US", format, size = "md", limitNote = true,
  hint, error, required, disabled = false, id, name, className, ref
}: NumberFieldProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const reduced = useReducedMotion();
  const [current, commit] = useControllable(value, defaultValue, onChange);
  const [draft, setDraft] = useState<string | null>(null);
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const [limit, setLimit] = useState<Edge | null>(null);
  const [spoken, setSpoken] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  // Held buttons and drags fire faster than renders, so they read the value from here.
  const now = useRef(current);
  now.current = current;
  const before = useRef(current);
  const timers = useRef<{ hold?: number; limit?: number }>({});
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const dragged = useRef(false);

  const places = Math.max(decimalsOf(step), format?.minimumFractionDigits ?? 0, format?.maximumFractionDigits ?? 0);
  const printer = new Intl.NumberFormat(locale, { minimumFractionDigits: decimalsOf(step), maximumFractionDigits: places, ...format });
  const parts = printer.formatToParts(-12345.5);
  const point = new Intl.NumberFormat(locale).formatToParts(.5).find(part => part.type === "decimal")?.value ?? ".";
  const comma = parts.find(part => part.type === "group")?.value ?? ",";
  const tidy = (n: number) => Number(n.toFixed(places));
  const clamp = (n: number) => Math.min(max, Math.max(min, tidy(n)));
  const say = (n: number) => affix(prefix, n) + printer.format(n) + affix(suffix, n);

  function read(text: string): number | null {
    const plain = text.split(comma).join("").replace(/\s/g, "").replace(point, ".");
    return /\d/.test(plain) && Number.isFinite(Number(plain)) ? Number(plain) : null;
  }

  useEffect(() => {
    const running = timers.current;
    return () => { window.clearTimeout(running.hold); window.clearTimeout(running.limit); };
  }, []);

  function warn(edge: Edge) {
    setLimit(edge);
    setSpoken(`${say(edge === "max" ? max : min)}, ${edge === "max" ? "maximum" : "minimum"}`);
  }

  function meet(edge: Edge) {
    window.clearTimeout(timers.current.limit);
    warn(edge);
    timers.current.limit = window.setTimeout(() => setLimit(null), 1500);
    if (reduced) return;
    const push = edge === "max" ? -4 : 4;
    figure.current?.animate?.(
      [{ translate: "0 0" }, { translate: `0 ${push}px`, offset: .3 }, { translate: "0 0" }],
      { duration: 260, easing: "cubic-bezier(.22, 1, .36, 1)" }
    );
  }

  /** Moves to a value inside the limits. Returns false when there was nowhere to go. */
  function go(target: number, announce = false) {
    const from = now.current, next = clamp(target);
    setDraft(null);
    window.clearTimeout(timers.current.limit);
    setLimit(null);
    if (next === from) {
      if (target > max) meet("max");
      else if (target < min) meet("min");
      return false;
    }
    setDirection(next > from ? 1 : -1);
    now.current = next;
    commit(next);
    if (announce) setSpoken(say(next));
    return true;
  }

  function settle() {
    if (draft === null) return;
    const typed = read(draft);
    setDraft(null);
    if (typed === null) return;
    const next = clamp(typed);
    if (typed > max) meet("max");
    else if (typed < min) meet("min");
    if (next !== now.current) {
      setDirection(next > now.current ? 1 : -1);
      now.current = next;
      commit(next);
    }
  }

  function type(text: string) {
    const legal = Array.from(text).filter((char, index) =>
      /\d/.test(char) || char === comma || /\s/.test(char) || (char === point && places > 0) || (char === "-" && min < 0 && index === 0)
    ).join("");
    if (draft === null) before.current = current;
    setDirection(0);
    setDraft(legal);
    const typed = read(legal);
    const over = typed !== null && typed > max;
    const under = typed !== null && typed < min;
    window.clearTimeout(timers.current.limit);
    if (over) warn("max");
    else if (!under) { setLimit(null); setSpoken(""); }
    // A number under the minimum may still be on its way to a longer one, so wait for a pause.
    else if (limit !== "min") {
      setLimit(null);
      timers.current.limit = window.setTimeout(() => warn("min"), 700);
    }
    if (typed !== null && typed >= min && !over && tidy(typed) !== now.current) {
      now.current = tidy(typed);
      commit(now.current);
    }
  }

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || disabled) return;
    const typed = draft === null ? null : read(draft);
    const from = typed === null ? now.current : typed;
    switch (event.key) {
      case "ArrowUp": go(from + (event.shiftKey ? largeStep : step)); break;
      case "ArrowDown": go(from - (event.shiftKey ? largeStep : step)); break;
      case "PageUp": go(from + largeStep); break;
      case "PageDown": go(from - largeStep); break;
      case "Home": if (draft !== null || event.shiftKey || !Number.isFinite(min)) return; go(min); break;
      case "End": if (draft !== null || event.shiftKey || max >= Number.MAX_SAFE_INTEGER) return; go(max); break;
      // Enter still submits the form around the field once the draft is settled.
      case "Enter": settle(); return;
      case "Escape":
        if (draft === null) return;
        setDraft(null);
        window.clearTimeout(timers.current.limit);
        setLimit(null);
        if (before.current !== now.current) { now.current = before.current; commit(before.current); }
        break;
      default: return;
    }
    event.preventDefault();
  }

  function hold(event: PointerEvent<HTMLButtonElement>, sign: 1 | -1) {
    if (event.button !== 0 || disabled) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    if (event.pointerType === "mouse") input.current?.focus({ preventScroll: true });
    const typed = draft === null ? null : read(draft);
    if (!go((typed ?? now.current) + sign * step, true)) return;
    let wait = 150;
    const again = () => {
      if (!go(now.current + sign * step, true)) return;
      wait = Math.max(40, wait * .88);
      timers.current.hold = window.setTimeout(again, wait);
    };
    timers.current.hold = window.setTimeout(again, 400);
  }
  const release = () => window.clearTimeout(timers.current.hold);

  const scrubbing = scrub && !disabled ? {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { x: event.clientX, from: now.current, moved: false };
      dragged.current = false;
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const start = drag.current;
      if (!start) return;
      const travel = event.clientX - start.x;
      if (!start.moved && Math.abs(travel) < 4) return;
      start.moved = dragged.current = true;
      const next = clamp(start.from + Math.trunc(travel / 6) * step);
      if (next !== now.current) go(next);
    },
    onPointerUp() { drag.current = null; },
    onPointerCancel() { drag.current = null; },
    // A drag that ends on the label is not a click on it.
    onClick(event: React.MouseEvent) { if (dragged.current) { event.preventDefault(); dragged.current = false; } }
  } : null;

  const text = draft ?? printer.format(current);
  const typed = draft === null ? null : read(draft);
  const outside = typed !== null && (typed > max || (typed < min && limit === "min"));
  const shown = draft !== null && typed !== null ? typed : current;
  const edge = limit;
  const stepper = (sign: 1 | -1) => {
    const stuck = sign > 0 ? current >= max : current <= min;
    return (
      <button type="button" tabIndex={-1} className={css.step} disabled={disabled} aria-disabled={stuck || undefined}
        aria-label={`${sign > 0 ? "Increase" : "Decrease"} ${label}`} aria-controls={inputId}
        onPointerDown={event => hold(event, sign)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
        onContextMenu={event => event.preventDefault()}
        onClick={event => { if (event.detail === 0) go(now.current + sign * step, true); }}>
        <HugeiconsIcon icon={sign > 0 ? PlusSignIcon : MinusSignIcon} {...glyph} />
      </button>
    );
  };

  return (
    <div className={cx(css.root, css[size], className)}>
      <Field htmlFor={inputId} hint={hint} error={error} required={required} disabled={disabled}
        label={scrubbing ? <span className={css.scrub} {...scrubbing}>{label}</span> : label}>
        <div className={css.control} data-disabled={disabled || undefined} data-invalid={!!error || undefined}
          data-limit={edge || undefined}>
          {stepper(-1)}
          <div className={css.middle} onPointerDown={event => {
            if (event.target === input.current || disabled) return;
            event.preventDefault();
            input.current?.focus();
            input.current?.select();
          }}>
            <span ref={figure} className={css.figure}>
              {prefix && <span className={css.affix} aria-hidden="true">{affix(prefix, shown)}</span>}
              <span className={css.number}>
                {draft === null
                  ? <NumberFieldDigits text={text} direction={direction} />
                  : <span className={css.mirror} aria-hidden="true">{draft || "\u200b"}</span>}
                <input ref={mergeRefs(input, ref)} id={inputId} className={css.input} value={text} disabled={disabled}
                  type="text" inputMode={min < 0 ? "text" : places ? "decimal" : "numeric"} autoComplete="off" spellCheck={false}
                  role="spinbutton" aria-valuenow={shown} aria-valuemin={Number.isFinite(min) ? min : undefined}
                  aria-valuemax={max < Number.MAX_SAFE_INTEGER ? max : undefined} aria-valuetext={say(shown)}
                  aria-invalid={!!error || outside || undefined} aria-required={required || undefined}
                  aria-describedby={cx(!!(error || hint) && `${inputId}-message`, limitNote && edge && `${inputId}-limit`) || undefined}
                  onChange={event => type(event.target.value)} onKeyDown={keys} onBlur={settle} />
              </span>
              {suffix && <span className={css.affix} aria-hidden="true">{affix(suffix, shown)}</span>}
            </span>
          </div>
          {stepper(1)}
          <AnimatePresence>
            {limitNote && edge && (
              <motion.span id={`${inputId}-limit`} className={css.note} aria-hidden="true"
                initial={{ opacity: 0, y: reduced ? 0 : 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                transition={reduced ? { duration: .1 } : springs.snap}>
                {edge === "max" ? "Max" : "Min"} {say(edge === "max" ? max : min)}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </Field>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  );
}

export default NumberField;
