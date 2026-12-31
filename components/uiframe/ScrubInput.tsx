/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { cx, mergeRefs, Portal, springs, useControllable, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./ScrubInput.module.css";

export type ScrubInputProps = {
  /** Accessible name, and the visible handle unless `icon` is given. */
  label: string;
  /** A 16px icon shown as the handle instead of the label text. */
  icon?: ReactNode;
  value?: number;
  defaultValue?: number;
  /** Fires on every scrub step. Save on `onCommit` instead. */
  onChange?: (value: number) => void;
  /** Fires once when a change settles: a drag ends, typing is confirmed, or a key step lands. */
  onCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Step with Alt held. A tenth of a step by default. */
  fineStep?: number;
  /** Step with Shift held. Ten steps by default. */
  coarseStep?: number;
  /** Pointer travel for one step, in px. */
  pixelsPerStep?: number;
  /** Runs from max back to min, as a rotation does. Needs both limits. */
  wrap?: boolean;
  unit?: string;
  defaultUnit?: string;
  /** Units people may type, such as ["px", "%"]. More than one makes the unit a button that cycles them. */
  units?: readonly string[];
  onUnitChange?: (unit: string) => void;
  /** Double-clicking the handle returns here. */
  resetValue?: number;
  /** Shows the position between min and max as a quiet fill. On when both limits are set. */
  track?: boolean;
  /** Holds the mouse in place during a drag, so it never runs out of screen. On by default, where the browser allows it. */
  pointerLock?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
  id?: string;
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

const decimalsOf = (n: number) => {
  const [base, power] = String(n).split("e-");
  return (base.split(".")[1]?.length ?? 0) + Number(power ?? 0);
};
const aliases: Record<string, string> = { deg: "°", "°": "deg" };

/** Works out "(100-24)/2" or "50%". Understands + - * / and parentheses over numbers that may carry a unit from `units`.
 *  Returns null for anything else, so nothing typed is ever run as code. */
export function scrubInputEvaluate(text: string, units: readonly string[] = []): { value: number; unit?: string } | null {
  const source = text.replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  let at = 0, unit: string | undefined, broken = false;
  const skip = () => { while (/\s/.test(source[at] ?? "")) at++; };
  const eat = (char: string) => { skip(); if (source[at] !== char) return false; at++; return true; };

  function atom(): number {
    if (eat("-")) return -atom();
    if (eat("+")) return atom();
    if (eat("(")) { const inner = sum(); if (!eat(")")) broken = true; return inner; }
    skip();
    const found = /^(\d+\.?\d*|\.\d+)/.exec(source.slice(at));
    if (!found) { broken = true; return 0; }
    at += found[0].length;
    skip();
    const word = /^(%|°|[a-z]+)/i.exec(source.slice(at))?.[0].toLowerCase();
    if (word) {
      const known = units.find(item => item.toLowerCase() === word || aliases[word] === item);
      if (known === undefined) broken = true;
      unit ??= known;
      at += word.length;
    }
    return Number(found[0]);
  }
  function product(): number {
    let total = atom();
    while (!broken) { if (eat("*")) total *= atom(); else if (eat("/")) total /= atom(); else break; }
    return total;
  }
  function sum(): number {
    let total = product();
    while (!broken) { if (eat("+")) total += product(); else if (eat("-")) total -= product(); else break; }
    return total;
  }

  const value = sum();
  skip();
  return broken || at < source.length || !Number.isFinite(value) ? null : { value, unit };
}

const spokenUnit = (unit: string) => unit === "%" ? " percent" : unit === "°" || unit === "deg" ? " degrees" : unit ? ` ${unit}` : "";

export function ScrubInput({
  label, icon, value, defaultValue = 0, onChange, onCommit, min = -Infinity, max = Infinity, step = 1,
  fineStep = step / 10, coarseStep = step * 10, pixelsPerStep = 2, wrap = false, unit, defaultUnit, units, onUnitChange,
  resetValue, track, pointerLock = true, size = "md", disabled = false, id, name, className, ref
}: ScrubInputProps) {
  const auto = useId();
  const inputId = id ?? auto;
  const reduced = useReducedMotion();
  const [current, setCurrent] = useControllable(value, defaultValue, onChange);
  const [measure, setMeasure] = useControllable(unit, defaultUnit ?? units?.[0] ?? "", onUnitChange);
  const [draft, setDraft] = useState<string | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [locked, setLocked] = useState(false);
  const [gear, setGear] = useState<"fine" | "coarse" | null>(null);
  const [wrong, setWrong] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const handle = useRef<HTMLLabelElement>(null);
  const now = useRef(current);
  now.current = current;
  const cancelled = useRef(false);
  const selectNext = useRef(false);
  const dragged = useRef(false);
  const drag = useRef<{ x: number; from: number; raw: number; moved: boolean; locked: boolean } | null>(null);
  // While the mouse is locked its real cursor is hidden; this one is drawn in its place.
  const cursorX = useMotionValue(0), cursorY = useMotionValue(0);

  const bounded = Number.isFinite(min) && Number.isFinite(max) && max > min;
  const places = Math.max(decimalsOf(step), decimalsOf(fineStep));
  const tidy = (n: number) => { const next = Number(n.toFixed(places)); return next === 0 ? 0 : next; };
  const loop = (n: number) => wrap && bounded ? min + (((n - min) % (max - min)) + (max - min)) % (max - min) : n;
  const fit = (n: number) => wrap && bounded ? (n >= min && n <= max ? tidy(n) : tidy(loop(n))) : tidy(Math.min(max, Math.max(min, n)));
  const known = units ?? (measure ? [measure] : []);

  // Pulling past a limit stretches the shell a little and lets go on release.
  const strain = useMotionValue(0);
  const stretch = useTransform(strain, pull => 1 + Math.abs(pull) / Math.max(root.current?.offsetWidth ?? 160, 1));
  const origin = useTransform(strain, pull => pull < 0 ? 1 : 0);
  const lean = useTransform(strain, pull => pull * .5);
  const release = () => { animate(strain, 0, reduced ? { duration: 0 } : springs.move); };

  function put(next: number) {
    if (next === now.current) return;
    now.current = next;
    setCurrent(next);
  }
  function kick(toward: number) {
    if (reduced) return;
    strain.set(toward * 6);
    release();
  }

  useIsoLayoutEffect(() => {
    if (selectNext.current) { selectNext.current = false; input.current?.select(); }
  });
  useEffect(() => {
    if (!wrong) return;
    const timer = window.setTimeout(() => setWrong(0), 900);
    return () => window.clearTimeout(timer);
  }, [wrong]);

  function settle() {
    if (cancelled.current) { cancelled.current = false; return; }
    if (draft === null) return;
    setDraft(null);
    const read = scrubInputEvaluate(draft, known);
    if (!read) {
      if (!draft.trim()) return;
      setWrong(times => times + 1);
      if (!reduced) root.current?.animate?.([{ translate: "0 0" }, { translate: "-4px 0" }, { translate: "3px 0" }, { translate: "0 0" }], { duration: 220 });
      return;
    }
    if (read.unit && read.unit !== measure) setMeasure(read.unit);
    const next = fit(read.value);
    if (!wrap && read.value > max) kick(1);
    else if (!wrap && read.value < min) kick(-1);
    if (next !== now.current) { put(next); onCommit?.(next); }
  }

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const sign = event.key === "ArrowUp" ? 1 : -1;
      const size = event.shiftKey ? coarseStep : event.altKey ? fineStep : step;
      const from = (draft !== null && scrubInputEvaluate(draft, known)?.value) || now.current;
      const next = fit(from + sign * size);
      setDraft(null);
      selectNext.current = true;
      if (next === now.current) { if (!wrap) kick(sign); return; }
      put(next);
      onCommit?.(next);
    } else if (event.key === "Enter") {
      settle();
      selectNext.current = true;
    } else if (event.key === "Escape" && draft !== null) {
      event.preventDefault();
      setDraft(null);
      selectNext.current = true;
    }
  }

  function lock() {
    const node = handle.current;
    if (!pointerLock || !node?.requestPointerLock) return;
    // The answer can come after the button is up again.
    document.addEventListener("pointerlockchange", () => {
      if (!drag.current && document.pointerLockElement === node) document.exitPointerLock();
    }, { once: true });
    try { Promise.resolve(node.requestPointerLock()).catch(() => {}); } catch { /* The drag works without it. */ }
  }
  function start(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, from: now.current, raw: now.current, moved: false, locked: false };
    dragged.current = false;
    cursorX.set(event.clientX);
    cursorY.set(event.clientY);
  }
  function pull(event: PointerEvent<HTMLElement>) {
    const at = drag.current;
    if (!at) return;
    const travel = at.locked ? event.movementX : event.clientX - at.x;
    if (!at.moved) {
      if (Math.abs(travel) < 3) return;
      at.moved = true;
      cancelled.current = document.activeElement === input.current;
      setDraft(null);
      input.current?.blur();
      setScrubbing(true);
      if (event.pointerType === "mouse") lock();
    }
    if (at.locked) {
      const wide = window.innerWidth;
      cursorX.set(((cursorX.get() + travel) % wide + wide) % wide);
    } else { cursorX.set(event.clientX); cursorY.set(event.clientY); }
    // The gear can change mid-drag, so travel is added up piece by piece rather than measured from the start.
    at.x = event.clientX;
    const size = event.shiftKey ? coarseStep : event.altKey ? fineStep : step;
    setGear(event.shiftKey ? "coarse" : event.altKey ? "fine" : null);
    at.raw += travel / pixelsPerStep * size;
    const stepped = Math.round(at.raw / size) * size;
    if (!wrap) {
      const over = at.raw > max ? at.raw - max : at.raw < min ? at.raw - min : 0;
      const far = over / size * pixelsPerStep;
      strain.set(reduced ? 0 : Math.sign(far) * 12 * (1 - Math.exp(-Math.abs(far) / 80)));
    }
    put(fit(stepped));
  }
  /** Ends a drag. Without `keep` the value goes back to where it started. */
  function finish(keep: boolean) {
    const at = drag.current;
    drag.current = null;
    if (!at?.moved) return;
    dragged.current = true;
    cancelled.current = false;
    if (document.pointerLockElement === handle.current) document.exitPointerLock();
    setLocked(false);
    setScrubbing(false);
    setGear(null);
    release();
    if (!keep) put(at.from);
    else if (now.current !== at.from) onCommit?.(now.current);
  }
  const ending = useRef(finish);
  ending.current = finish;
  useEffect(() => {
    if (!scrubbing) return;
    function stop(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || !drag.current) return;
      event.preventDefault();
      ending.current(false);
    }
    function held() {
      const at = drag.current;
      if (!at) return;
      if (document.pointerLockElement === handle.current) { at.locked = true; setLocked(true); }
      // Browsers spend Escape on the lock and send no key, so a lost lock means cancel, unless the window itself was left.
      else if (at.locked) ending.current(!document.hasFocus());
    }
    held();
    document.addEventListener("keydown", stop, true);
    document.addEventListener("pointerlockchange", held);
    document.documentElement.setAttribute("data-uf-scrubbing", "");
    document.documentElement.style.cursor = "ew-resize";
    return () => {
      document.removeEventListener("keydown", stop, true);
      document.removeEventListener("pointerlockchange", held);
      document.documentElement.removeAttribute("data-uf-scrubbing");
      document.documentElement.style.cursor = "";
    };
  }, [scrubbing]);

  const share = bounded ? Math.min(1, Math.max(0, (current - min) / (max - min))) : 0;
  const text = draft ?? String(tidy(current));
  return (
    <div ref={root} className={cx(css.root, css[size], className)} data-scrubbing={scrubbing || undefined}
      data-invalid={wrong > 0 || undefined} data-disabled={disabled || undefined}>
      <motion.span className={css.shell} aria-hidden="true" style={{ scaleX: stretch, originX: origin }}>
        {(track ?? bounded) && bounded && <span className={css.fill} data-still={scrubbing || undefined} style={{ transform: `scaleX(${share})` }} />}
      </motion.span>
      <label ref={handle} htmlFor={inputId} className={css.handle} data-icon={icon ? "" : undefined}
        title={icon ? label : undefined}
        onPointerDown={start} onPointerMove={pull} onPointerUp={() => finish(true)} onPointerCancel={() => finish(false)}
        onClick={event => {
          event.preventDefault();
          // Letting go of a drag also counts as a click.
          if (dragged.current) { dragged.current = false; return; }
          if (disabled) return;
          input.current?.focus();
          input.current?.select();
        }}
        onDoubleClick={() => {
          if (resetValue === undefined || disabled) return;
          setDraft(null);
          const next = fit(resetValue);
          selectNext.current = true;
          if (next !== now.current) { put(next); onCommit?.(next); }
        }}>
        {icon ? <span aria-hidden="true">{icon}</span> : label}
      </label>
      <motion.span className={css.body} style={{ x: lean }}>
        <input ref={mergeRefs(input, ref)} id={inputId} className={css.input} type="text" value={text} disabled={disabled}
          inputMode="text" autoComplete="off" spellCheck={false} role="spinbutton" aria-label={label}
          aria-valuenow={current} aria-valuetext={`${tidy(current)}${spokenUnit(measure)}`}
          aria-valuemin={Number.isFinite(min) ? min : undefined} aria-valuemax={Number.isFinite(max) ? max : undefined}
          aria-invalid={wrong > 0 || undefined}
          onFocus={event => event.currentTarget.select()} onChange={event => setDraft(event.target.value)}
          onKeyDown={keys} onBlur={settle} />
        {units && units.length > 1 ? (
          <button type="button" className={css.unit} disabled={disabled} aria-label={`${label} unit: ${spokenUnit(measure).trim()}. Change unit`}
            onClick={() => setMeasure(units[(units.indexOf(measure) + 1) % units.length])}>
            <span key={measure} className={css.swap}>{measure}</span>
          </button>
        ) : measure && <span className={css.unit} aria-hidden="true">{measure}</span>}
      </motion.span>
      <AnimatePresence>
        {gear && (
          <motion.span className={css.gear} aria-hidden="true" initial={{ opacity: 0, y: reduced ? 0 : 4 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }} transition={reduced ? { duration: .1 } : springs.snap}>
            ×{tidy((gear === "fine" ? fineStep : coarseStep) / step)}
          </motion.span>
        )}
      </AnimatePresence>
      {locked && (
        <Portal>
          <motion.svg className={css.cursor} style={{ x: cursorX, y: cursorY }} width="24" height="14" viewBox="0 0 24 14" aria-hidden="true">
            <path d="M1.5 7 7 1.5V5h10V1.5L22.5 7 17 12.5V9H7v3.5Z" />
          </motion.svg>
        </Portal>
      )}
      {name && <input type="hidden" name={name} value={`${tidy(current)}${measure}`} disabled={disabled} />}
    </div>
  );
}

export default ScrubInput;
