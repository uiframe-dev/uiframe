/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ComponentPropsWithoutRef, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject
} from "react";
import { animate, AnimatePresence, motion, useMotionValue, usePresence, useTransform } from "motion/react";
import { AlertCircleIcon, ArrowDown01Icon, Cancel01Icon, Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, Portal, springs, useAnchored, useControllable, useDismiss, VisuallyHidden, type Side, useFirstHtml, useReducedMotion } from "./core";
import { useFieldControl } from "./Field";
import css from "./MorphSelect.module.css";

export type MorphSelectOption = {
  value: string;
  label: string;
  icon?: ReactNode;
  /** Quiet detail at the end of the row, such as a count. */
  meta?: string;
  /** Extra words that search should find. */
  keywords?: string;
  disabled?: boolean;
};
export type MorphSelectGroup = { label: string; options: readonly MorphSelectOption[] };
export type MorphSelectItem = MorphSelectOption | MorphSelectGroup;

export type MorphSelectProps = {
  /** Leave out inside a Field: its label, message and invalid state are used. */
  label?: string;
  /** Keeps the label for assistive tech only. */
  hideLabel?: boolean;
  items: readonly MorphSelectItem[];
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (value: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string;
  /** "auto" adds a search field above eight options. */
  searchable?: boolean | "auto";
  searchPlaceholder?: string;
  /** Width of the open list in px. Never narrower than the trigger. */
  panelWidth?: number;
  /** Tallest the list gets before it scrolls, in px. */
  maxListHeight?: number;
  /** The trigger edge that stays put while the list grows. */
  align?: "start" | "end";
  /** Fills the column, like a form field, instead of fitting its value. */
  block?: boolean;
  required?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

const grouped = (item: MorphSelectItem): item is MorphSelectGroup => "options" in item;

function Face({ option, placeholder }: { option?: MorphSelectOption; placeholder: string }) {
  return (
    <span className={css.face} data-empty={!option || undefined}>
      {option?.icon && <span className={css.icon} aria-hidden="true">{option.icon}</span>}
      <span className={css.name}>{option?.label ?? placeholder}</span>
    </span>
  );
}

export type MorphSelectSurfaceProps = Omit<ComponentPropsWithoutRef<"div">, "style"> & {
  /** The control it grows out of. */
  anchor: RefObject<HTMLElement | null>;
  layer: RefObject<HTMLDivElement | null>;
  /** From useAnchored, with a gap of minus the trigger height, so the surface lies over the trigger. */
  place: { style: CSSProperties; side: Side };
  width: number | string;
  /** For content that does not repeat the trigger: the trigger shows through at first, and the content fades in on the way. */
  fade?: boolean;
  /** Set on the clipped content box. */
  contentClassName?: string;
};

/** A surface that starts exactly over its trigger, grows to its own size, and shrinks back on close. Goes directly inside AnimatePresence. */
export function MorphSelectSurface({
  anchor, layer, place, width, fade = false, className, contentClassName, children, ...rest
}: MorphSelectSurfaceProps) {
  const reduced = useReducedMotion();
  const [present, leave] = usePresence();
  const grown = useMotionValue(0);
  const top = useMotionValue(0), right = useMotionValue(0), bottom = useMotionValue(0), left = useMotionValue(0);
  const edges = [top, right, bottom, left];
  const inset = { top: useTransform([grown, top], ([t, e]: number[]) => (1 - t) * e), right: useTransform([grown, right], ([t, e]: number[]) => (1 - t) * e),
    bottom: useTransform([grown, bottom], ([t, e]: number[]) => (1 - t) * e), left: useTransform([grown, left], ([t, e]: number[]) => (1 - t) * e) };
  const radius = useTransform(grown, [0, 1], [14, 20]);
  const clipPath = useTransform([inset.top, inset.right, inset.bottom, inset.left, radius],
    ([t, r, b, l, c]: number[]) => `inset(${t}px ${r}px ${b}px ${l}px round ${c}px)`);

  const solid = useTransform(grown, [0, .16], [fade ? 0 : 1, 1]);
  const ink = useTransform(grown, [.12, .6], [fade ? 0 : 1, 1]);

  /** How far each edge of the surface is from the same edge of the trigger. */
  function measure() {
    const a = anchor.current?.getBoundingClientRect(), b = layer.current?.getBoundingClientRect();
    if (!a || !b) return;
    [a.top - b.top, b.right - a.right, b.bottom - a.bottom, a.left - b.left].forEach((gap, index) => edges[index].set(gap));
  }
  useLayoutEffect(measure, [place.style]);
  useLayoutEffect(() => {
    measure();
    const run = animate(grown, present ? 1 : 0, {
      ...(reduced ? { duration: 0 } : present ? springs.move : { type: "spring", stiffness: 620, damping: 50 }),
      onComplete: () => { if (!present) leave?.(); }
    });
    return () => run.stop();
  }, [present]);

  return (
    <div {...rest} ref={layer} className={cx(css.layer, className)} data-side={place.side} inert={!present}
      style={{ ...place.style, width, visibility: "visible" }}>
      <motion.div className={css.frame} style={{ ...inset, borderRadius: radius, opacity: solid }} />
      <motion.div className={cx(css.content, contentClassName)} style={{ clipPath, opacity: ink }}>{children}</motion.div>
    </div>
  );
}

export function MorphSelect({
  label, hideLabel = false, items, value: given, defaultValue = null, onChange, placeholder = "Select", hint, error,
  searchable = "auto", searchPlaceholder, panelWidth = 272, maxListHeight = 296, align = "start", block = false,
  required = false, disabled: off = false, name, id, className
}: MorphSelectProps) {
  const auto = useId();
  const outer = useFieldControl();
  const bare = label === undefined;
  const field = id ?? (bare ? outer.id : undefined) ?? auto;
  const disabled = off || (bare && !!outer.disabled);
  const [value, setValue] = useControllable<string | null>(given, defaultValue, onChange as ((next: string | null) => void) | undefined);
  const [open, setOpen] = useState(false);
  // Outlasts open until the surface has shrunk back, so the trigger never shows behind its rounder corners.
  const [covered, setCovered] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [size, setSize] = useState({ width: 0, height: 38 });
  const [mark, setMark] = useState<{ top: number; height: number } | null>(null);
  const [tall, setTall] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ term: "", time: 0 });
  const reduced = useReducedMotion(), first = useFirstHtml();
  // A negative gap lays the surface over the trigger, so the trigger itself appears to grow.
  const place = useAnchored(trigger, layer, open, { gap: -size.height, align });
  useDismiss(open, reason => close(reason === "escape"), [trigger, layer]);

  const all = useMemo(() => items.flatMap(item => grouped(item) ? item.options : [item]), [items]);
  const chosen = all.find(option => option.value === value);
  const search = searchable === "auto" ? all.length > 8 : searchable;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const fits = (option: MorphSelectOption) => {
    const text = `${option.label} ${option.meta ?? ""} ${option.keywords ?? ""}`.toLowerCase();
    return words.every(word => text.includes(word));
  };
  const shown = items.flatMap((item): MorphSelectItem[] => {
    if (!grouped(item)) return fits(item) ? [item] : [];
    const options = item.options.filter(fits);
    return options.length ? [{ ...item, options }] : [];
  });
  const flat = shown.flatMap(item => grouped(item) ? item.options : [item]);
  const usable = flat.filter(option => !option.disabled);
  const current = usable.find(option => option.value === active) ?? (query ? usable[0] : undefined);
  const optionId = (option: MorphSelectOption) => `${field}-option-${all.indexOf(option)}`;
  const nodeOf = (option?: MorphSelectOption) => option && list.current?.querySelector<HTMLElement>(`[id="${CSS.escape(optionId(option))}"]`);

  function show(first?: MorphSelectOption, seed = "") {
    const box = trigger.current?.getBoundingClientRect();
    if (box) setSize({ width: box.width, height: box.height });
    const open = all.filter(option => !option.disabled);
    setActive((first ?? (chosen && !chosen.disabled ? chosen : open[0]))?.value ?? null);
    setQuery(seed);
    setTall(null);
    setCovered(true);
    setOpen(true);
  }
  function close(refocus = true) {
    setOpen(false);
    if (refocus) trigger.current?.focus({ preventScroll: true });
  }
  function pick(option?: MorphSelectOption) {
    if (!option || option.disabled) return;
    if (option.value !== value) setValue(option.value);
    close();
  }
  function reveal(option?: MorphSelectOption) {
    const node = nodeOf(option), box = scroller.current;
    if (!node || !box) return;
    const low = node.offsetTop - 34, high = node.offsetTop + node.offsetHeight + 6;
    if (low < box.scrollTop) box.scrollTop = low;
    else if (high > box.scrollTop + box.clientHeight) box.scrollTop = high - box.clientHeight;
  }

  // On open: focus the search field, and centre the list on the current choice.
  useLayoutEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    const node = nodeOf(current), box = scroller.current;
    if (node && box) box.scrollTop = node.offsetTop - (box.clientHeight - node.offsetHeight) / 2;
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    const node = nodeOf(current);
    setMark(node ? { top: node.offsetTop, height: node.offsetHeight } : null);
    if (list.current && query) setTall(Math.min(maxListHeight, list.current.offsetHeight));
    else if (list.current && tall !== null) setTall(Math.min(maxListHeight, list.current.offsetHeight));
  }, [open, query, current?.value]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);

  function step(index: number) {
    const next = usable[Math.max(0, Math.min(usable.length - 1, index))];
    if (!next) return;
    setActive(next.value);
    reveal(next);
  }
  function keys(event: KeyboardEvent) {
    if (disabled || event.nativeEvent.isComposing || event.ctrlKey || event.metaKey) return;
    const printable = event.key.length === 1 && !event.altKey;
    if (!open) {
      const free = all.filter(option => !option.disabled);
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) { event.preventDefault(); show(); }
      else if (event.key === "Home" || event.key === "End") { event.preventDefault(); show(free[event.key === "Home" ? 0 : free.length - 1]); }
      else if (printable && search) { event.preventDefault(); show(undefined, event.key); }
      else if (printable) { event.preventDefault(); show(jump(event.key, free)); }
      return;
    }
    const at = current ? usable.indexOf(current) : -1;
    const typing = event.target === input.current;
    switch (event.key) {
      case "ArrowDown": event.preventDefault(); step(at + 1); return;
      case "ArrowUp": event.preventDefault(); if (event.altKey) pick(current); else step(at - 1); return;
      case "PageDown": event.preventDefault(); step(at + 8); return;
      case "PageUp": event.preventDefault(); step(at - 8); return;
      case "Home": if (typing && query) return; event.preventDefault(); step(0); return;
      case "End": if (typing && query) return; event.preventDefault(); step(usable.length - 1); return;
      case "Enter": event.preventDefault(); pick(current); return;
      // Focus goes back to the trigger first, so Tab continues from there.
      case "Tab": close(); return;
      case " ": if (typing) return; event.preventDefault(); pick(current); return;
    }
    if (!printable || typing) return;
    event.preventDefault();
    const found = jump(event.key, usable);
    if (found) step(usable.indexOf(found));
  }
  function jump(key: string, options: MorphSelectOption[]) {
    const now = performance.now();
    const term = (now - typed.current.time < 600 ? typed.current.term : "") + key.toLowerCase();
    typed.current = { term, time: now };
    return options.find(option => option.label.toLowerCase().startsWith(term));
  }

  const row = (option: MorphSelectOption) => (
    <div key={option.value} id={optionId(option)} role="option" className={css.option} aria-selected={option.value === value}
      aria-disabled={option.disabled || undefined} data-active={option === current || undefined}
      onPointerMove={event => { if (event.pointerType === "mouse" && !option.disabled && option !== current) setActive(option.value); }}
      onClick={() => pick(option)}>
      {option.icon && <span className={css.icon} aria-hidden="true">{option.icon}</span>}
      <span className={css.name}>{option.label}</span>
      {option.meta && <span className={css.meta}>{option.meta}</span>}
      <span className={css.check}>{option.value === value && <HugeiconsIcon icon={Tick02Icon} {...glyph} />}</span>
    </div>
  );
  const message = error || hint;
  const combobox = {
    role: "combobox", "aria-haspopup": "listbox", "aria-expanded": open, "aria-controls": open ? `${field}-list` : undefined,
    "aria-activedescendant": open && current ? optionId(current) : undefined
  } as const;

  return (
    <div className={cx(css.root, className)} data-block={block || undefined} data-align={align}>
      {!bare && <label htmlFor={field} className={css.label} data-hidden={hideLabel || undefined}>{label}</label>}
      <button {...combobox} ref={trigger} id={field} type="button" className={css.trigger} data-covered={covered || undefined} disabled={disabled} tabIndex={open && search ? -1 : undefined}
        aria-invalid={!!error || (bare && outer["aria-invalid"]) || undefined} aria-required={required || (bare && outer["aria-required"]) || undefined}
        aria-describedby={cx(message && `${field}-note`, bare && outer["aria-describedby"]) || undefined}
        onClick={() => { if (open) close(); else show(); }} onKeyDown={keys}
        onBlur={event => { if (open && !layer.current?.contains(event.relatedTarget as Node)) setOpen(false); }}>
        <motion.span key={value ?? ""} className={css.swap} initial={first ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0 : .18 }}>
          <Face option={chosen} placeholder={placeholder} />
        </motion.span>
        <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
      </button>
      {message && <p id={`${field}-note`} className={css.message} data-invalid={!!error || undefined}>
        {error && <HugeiconsIcon icon={AlertCircleIcon} size={14} strokeWidth={1.6} aria-hidden />}{message}
      </p>}
      {name && <input type="hidden" name={name} value={value ?? ""} disabled={disabled} />}
      <Portal>
        <AnimatePresence onExitComplete={() => setCovered(false)}>
          {open && (
            <MorphSelectSurface key="surface" anchor={trigger} layer={layer} place={place}
              width={Math.max(size.width, Math.min(panelWidth, window.innerWidth - 16))}>
              <div className={css.lid} style={{ height: size.height }}
                onMouseDown={event => { if (event.target !== input.current) event.preventDefault(); }}
                onClick={event => { if (!search && event.currentTarget.contains(event.target as Node)) close(); }}>
                {search ? <>
                  <HugeiconsIcon icon={Search01Icon} {...glyph} />
                  <input {...combobox} ref={input} className={css.input} value={query} aria-label={label ? `Search ${label}` : "Search options"} aria-autocomplete="list"
                    placeholder={searchPlaceholder ?? chosen?.label ?? "Search"} autoComplete="off" spellCheck={false}
                    onChange={event => { setQuery(event.target.value); setActive(null); if (scroller.current) scroller.current.scrollTop = 0; }}
                    onKeyDown={keys} />
                  <button type="button" tabIndex={-1} className={css.act} aria-label={query ? "Clear search" : "Close"}
                    onClick={() => { if (query) { setQuery(""); setActive(value); input.current?.focus(); } else close(); }}>
                    <HugeiconsIcon icon={query ? Cancel01Icon : ArrowDown01Icon} {...glyph} data-flip={!query || undefined} />
                  </button>
                </> : <>
                  <Face option={chosen} placeholder={placeholder} />
                  <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} data-flip="" />
                </>}
              </div>
              <motion.div ref={scroller} className={css.scroller} style={{ maxHeight: maxListHeight }}
                initial={false} animate={{ height: tall ?? "auto" }} transition={reduced ? { duration: 0 } : springs.move}>
                <div ref={list} id={`${field}-list`} role="listbox" aria-label={label ?? "Options"} className={css.list}
                  onMouseDown={event => event.preventDefault()}>
                  {mark && <span className={css.mark} aria-hidden="true" style={{ height: mark.height, transform: `translateY(${mark.top}px)` }} />}
                  {shown.map(item => grouped(item) ? (
                    <div key={item.label} role="group" aria-label={item.label} className={css.group}>
                      <div className={css.heading} aria-hidden="true">{item.label}</div>
                      {item.options.map(row)}
                    </div>
                  ) : row(item))}
                  {flat.length === 0 && <p className={css.empty}>No match for “{query.trim()}”</p>}
                </div>
              </motion.div>
            </MorphSelectSurface>
          )}
        </AnimatePresence>
      </Portal>
      <VisuallyHidden role="status">
        {open && query ? (flat.length ? `${flat.length} ${flat.length === 1 ? "result" : "results"}` : "No matches") : ""}
      </VisuallyHidden>
    </div>
  );
}

export default MorphSelect;
