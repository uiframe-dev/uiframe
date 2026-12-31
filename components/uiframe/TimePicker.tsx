/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, Portal, springs, useAnchored, useControllable, useDismiss, useReducedMotion } from "./core";
import { DatePickerTrigger } from "./DatePickerTrigger";
import { Field } from "./Field";
import css from "./TimePicker.module.css";

export type TimePickerProps = {
  label: string;
  /** 24-hour "HH:mm". An empty string means no time. */
  value?: string;
  defaultValue?: string;
  onChange?: (time: string) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  /** Minutes between two options. */
  step?: 5 | 10 | 15 | 20 | 30 | 60;
  /** Earliest and latest time offered, "HH:mm". */
  min?: string;
  max?: string;
  /** Return true to block a time, such as a taken slot. */
  disabledTimes?: (time: string) => boolean;
  /** How times are written. The value is always 24-hour. */
  hours?: "12h" | "24h";
  required?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

const toMinutes = (time: string) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};
const toTime = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
function show(time: string, hours: "12h" | "24h") {
  if (hours === "24h") return time;
  const [hour, minute] = time.split(":");
  return `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? "AM" : "PM"}`;
}

export function TimePicker({
  label, value: given, defaultValue = "", onChange, hint, error, placeholder = "Select a time", step = 15,
  min = "00:00", max = "23:59", disabledTimes, hours = "12h", required = false, disabled = false, name, id, className
}: TimePickerProps) {
  const auto = useId();
  const field = id ?? auto;
  const reduced = useReducedMotion();
  const [value, setValue] = useControllable(given, defaultValue, onChange);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const trigger = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const typed = useRef({ term: "", time: 0 });
  const place = useAnchored(trigger, layer, open, { gap: 6, matchWidth: true });
  useDismiss(open, () => setOpen(false), [trigger, layer]);

  const times = useMemo(() => {
    const list: string[] = [];
    for (let minute = Math.ceil(toMinutes(min) / step) * step; minute <= Math.min(toMinutes(max), 1439); minute += step) list.push(toTime(minute));
    return list;
  }, [min, max, step]);
  const off = (index: number) => !!disabledTimes?.(times[index]);

  const before = useRef(value);
  const trend = useRef<1 | -1>(1);
  if (before.current !== value) {
    trend.current = value && before.current && value < before.current ? -1 : 1;
    before.current = value;
  }

  /** Nearest open option at or after an index, looking one way and then the other. */
  function seek(index: number, way: 1 | -1) {
    for (const go of [way, -way]) {
      for (let at = Math.max(0, Math.min(times.length - 1, index)); at >= 0 && at < times.length; at += go) if (!off(at)) return at;
    }
    return -1;
  }
  function reveal(index: number, block: ScrollLogicalPosition = "nearest") {
    layer.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.scrollIntoView({ block });
  }
  function start() {
    // Without a value the list opens on the morning, not on midnight.
    const target = value || "09:00";
    const at = times.findIndex(time => time >= target);
    setActive(seek(at < 0 ? times.length - 1 : at, 1));
    setOpen(true);
  }
  // Only the list scrolls to its option; the page behind it stays put.
  useLayoutEffect(() => {
    const list = layer.current, option = list?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (open && list && option) list.scrollTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2;
  }, [open]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  function pick(index: number) {
    if (index < 0 || off(index)) return;
    setValue(times[index]);
    setOpen(false);
  }
  function move(index: number) {
    if (index < 0) return;
    setActive(index);
    reveal(index);
  }

  function keys(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey) return;
    const digit = /^[0-9:]$/.test(event.key);
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) { event.preventDefault(); start(); return; }
      if (!digit) return;
      start();
    }
    const hour = Math.max(1, Math.round(60 / step));
    switch (event.key) {
      case "ArrowDown": event.preventDefault(); if (active < times.length - 1) move(seek(active + 1, 1)); return;
      case "ArrowUp": event.preventDefault(); if (event.altKey) pick(active); else if (active > 0) move(seek(active - 1, -1)); return;
      case "PageDown": event.preventDefault(); move(seek(active + hour, 1)); return;
      case "PageUp": event.preventDefault(); move(seek(active - hour, -1)); return;
      case "Home": event.preventDefault(); move(seek(0, 1)); return;
      case "End": event.preventDefault(); move(seek(times.length - 1, -1)); return;
      case "Enter": case " ": event.preventDefault(); pick(active); return;
      case "Tab": setOpen(false); return;
    }
    if (!digit) return;
    event.preventDefault();
    const now = performance.now();
    const term = (now - typed.current.time < 900 ? typed.current.term : "") + event.key;
    typed.current = { term, time: now };
    // Typing "2:3" or "14" finds the time the way it is written in the list. With AM and PM the daytime match wins.
    const matches = times.map((_, index) => index).filter(index => !off(index)
      && (show(times[index], hours).startsWith(term) || times[index].startsWith(term.padStart(term.includes(":") ? 5 : 2, "0"))));
    const best = matches.find(index => show(times[index], hours).startsWith(term) && times[index] >= "07:00") ?? matches[0];
    if (best !== undefined) { setActive(best); requestAnimationFrame(() => reveal(best)); }
  }

  return (
    <div className={cx(css.root, className)}>
      <Field label={label} htmlFor={field} hint={hint} error={error} required={required}>
        <DatePickerTrigger ref={trigger} id={field} popup="listbox" open={open} disabled={disabled}
          icon={<HugeiconsIcon icon={Clock01Icon} {...glyph} />}
          text={value ? show(value, hours) : ""} placeholder={placeholder} trend={trend.current}
          invalid={!!error} required={required} aria-describedby={hint || error ? `${field}-message` : undefined}
          aria-controls={open ? `${field}-list` : undefined}
          aria-activedescendant={open && active >= 0 ? `${field}-${active}` : undefined}
          onClick={() => { if (open) setOpen(false); else start(); }} onKeyDown={keys} />
      </Field>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      <Portal>
        <AnimatePresence>
          {open && (
            <motion.div ref={layer} id={`${field}-list`} role="listbox" aria-label={label} className={css.layer}
              style={{ ...place.style, maxHeight: 252, visibility: "visible" }}
              onPointerDown={event => { if (event.pointerType === "mouse") event.preventDefault(); }}
              onMouseDown={event => event.preventDefault()}
              initial={{ opacity: 0, y: reduced ? 0 : place.side === "top" ? 6 : -6 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : .1 } }}
              transition={reduced ? { duration: 0 } : { ...springs.move, opacity: { duration: .14 } }}>
              {times.length === 0 && <p className={css.empty}>No times in this window</p>}
              {times.map((time, index) => (
                <div key={time} id={`${field}-${index}`} role="option" data-index={index} className={css.option}
                  aria-selected={time === value} aria-disabled={off(index) || undefined} data-active={index === active || undefined}
                  onPointerMove={event => { if (event.pointerType === "mouse" && !off(index) && index !== active) setActive(index); }}
                  onClick={() => pick(index)}>
                  <span>{show(time, hours)}</span>
                  {time === value && <HugeiconsIcon icon={Tick02Icon} {...glyph} />}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}

export default TimePicker;
