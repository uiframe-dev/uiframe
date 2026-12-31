/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type KeyboardEvent, type PointerEvent, type ReactNode
} from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, CommandIcon, Search01Icon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { StatePanel } from "./StatePanel";
import {
  cx, glyph, Portal, springs, useControllable, useDismiss, useFocusTrap, useScrollLock, VisuallyHidden, useReducedMotion
} from "./core";
import css from "./CommandPalette.module.css";

export type CommandPaletteItem = {
  id: string;
  label: string;
  description?: string;
  /** Heading the item sits under. Default "Actions". */
  group?: string;
  /** Other words people may type for it. */
  keywords?: readonly string[];
  icon?: ReactNode;
  /** One entry per key, for example ["Shift", "N"]. Shown only; binding it is up to the host. */
  shortcut?: readonly string[];
  disabled?: boolean;
};
export type CommandPaletteProps = {
  items: readonly CommandPaletteItem[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Runs the chosen item. The palette closes first. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Opens and closes the palette with Cmd or Ctrl and K. */
  hotkey?: boolean;
  label?: string;
  placeholder?: string;
  className?: string;
};

type Span = [from: number, to: number];
type Hit = { item: CommandPaletteItem; index: number; spans: Span[] };
type Group = { name: string; hits: Hit[] };

const startsWord = (text: string, at: number) => at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1]);

function findWord(text: string, term: string) {
  let at = text.indexOf(term);
  while (at > 0 && !startsWord(text, at)) at = text.indexOf(term, at + 1);
  return at;
}

/** Openings of consecutive words: "ip" and "inpe" both find "Invite people". */
function initials(text: string, term: string): Span[] | null {
  const starts = Array.from(text, (_, at) => at).filter(at => /[\p{L}\p{N}]/u.test(text[at] ?? "") && startsWord(text, at));
  function from(word: number, left: string): Span[] | null {
    if (!left) return [];
    const at = starts[word];
    if (at === undefined) return null;
    const end = starts[word + 1] ?? text.length;
    let size = 0;
    while (size < left.length && at + size < end && text[at + size] === left[size]) size++;
    for (; size > 0; size--) {
      const rest = from(word + 1, left.slice(size));
      if (rest) return [[at, at + size], ...rest];
    }
    return null;
  }
  for (let word = 0; word < starts.length; word++) {
    const found = from(word, term);
    if (found) return found;
  }
  return null;
}

function matchTerm(item: CommandPaletteItem, term: string): { weight: number; spans: Span[] } | null {
  const text = item.label.toLowerCase();
  const word = findWord(text, term);
  if (word >= 0) return { weight: word === 0 ? 6 : 5, spans: [[word, word + term.length]] };
  const short = term.length > 1 ? initials(text, term) : null;
  if (short) return { weight: 4, spans: short };
  const inside = term.length > 2 ? text.indexOf(term) : -1;
  if (inside >= 0) return { weight: 3, spans: [[inside, inside + term.length]] };
  if (item.keywords?.some(keyword => findWord(keyword.toLowerCase(), term) >= 0)) return { weight: 2, spans: [] };
  if ([item.description, item.group].some(copy => copy && findWord(copy.toLowerCase(), term) >= 0)) return { weight: 1, spans: [] };
  return null;
}

/** Every typed word must match. Strongest matches lead, and a group moves up with its best item. */
function search(items: readonly CommandPaletteItem[], query: string): { groups: Group[]; flat: CommandPaletteItem[] } {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = items.flatMap(item => {
    const matches = terms.map(term => matchTerm(item, term));
    if (matches.includes(null)) return [];
    return [{
      item, weight: matches.reduce((sum, match) => sum + (match?.weight ?? 0), 0),
      spans: matches.flatMap(match => match?.spans ?? [])
    }];
  }).sort((a, b) => b.weight - a.weight);
  const groups = new Map<string, Hit[]>();
  for (const { item, spans } of found) {
    const name = item.group ?? "Actions";
    groups.set(name, [...groups.get(name) ?? [], { item, spans, index: 0 }]);
  }
  const flat: CommandPaletteItem[] = [];
  for (const hits of groups.values()) for (const hit of hits) hit.index = flat.push(hit.item) - 1;
  return { groups: [...groups].map(([name, hits]) => ({ name, hits })), flat };
}

function Marked({ text, spans }: { text: string; spans: Span[] }) {
  if (!spans.length) return text;
  const pieces: { text: string; hit: boolean }[] = [];
  Array.from({ length: text.length }, (_, at) => {
    const hit = spans.some(([from, to]) => at >= from && at < to);
    const last = pieces[pieces.length - 1];
    if (last?.hit === hit) last.text += text[at]; else pieces.push({ text: text[at], hit });
  });
  return pieces.map((piece, at) => piece.hit ? <mark key={at} className={css.hit}>{piece.text}</mark> : piece.text);
}

function Palette({ items, label, placeholder, className, onClose, onRun }: {
  items: readonly CommandPaletteItem[]; label: string; placeholder: string; className?: string;
  onClose: () => void; onRun: (item: CommandPaletteItem) => void;
}) {
  const uid = useId();
  const reduced = useReducedMotion();
  const present = useIsPresent();
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: -1, y: -1 });
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  // Only the pointer makes the highlight glide. Arrow keys and typing land it at once, so it never trails the keyboard.
  const [gliding, setGliding] = useState(false);
  const [height, setHeight] = useState<number | "auto">("auto");
  const { groups, flat } = useMemo(() => search(items, query), [items, query]);
  const enabled = flat.flatMap((item, index) => item.disabled ? [] : [index]);
  const active = enabled.includes(cursor) ? cursor : enabled[0] ?? -1;
  const optionId = (index: number) => `${uid}-option-${index}`;

  useFocusTrap(panel, present);
  useScrollLock(present);
  useDismiss(present, onClose, [panel]);

  // The press that closes the palette must not also blur the control that gets focus back. On touch the mouse press
  // follows when the finger lifts, often after the layer has gone and onto the page below, so it is called off early.
  useEffect(() => {
    const node = layer.current;
    if (!node) return;
    const press = (event: Event) => { if (!panel.current?.contains(event.target as Node)) event.preventDefault(); };
    node.addEventListener("mousedown", press);
    node.addEventListener("touchstart", press, { passive: false });
    return () => { node.removeEventListener("mousedown", press); node.removeEventListener("touchstart", press); };
  }, []);

  useLayoutEffect(() => {
    const node = list.current;
    if (!node) return;
    const watch = new ResizeObserver(() => setHeight(node.offsetHeight));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (active < 0) return;
    if (active === enabled[0]) list.current?.scrollTo({ top: 0 });
    else document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
  }, [active, flat]);

  function type(next: string) { setQuery(next); setCursor(-1); setGliding(false); }
  function clear() { type(""); input.current?.focus(); }

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const at = enabled.indexOf(active);
    let next: number | undefined;
    switch (event.key) {
      case "ArrowDown": next = enabled[(at + 1) % enabled.length]; break;
      case "ArrowUp": next = enabled[(at - 1 + enabled.length) % enabled.length]; break;
      case "Home": next = enabled[0]; break;
      case "End": next = enabled[enabled.length - 1]; break;
      case "Enter":
        event.preventDefault();
        if (active >= 0) onRun(flat[active]);
        return;
      case "Escape":
        // Handled here first, so Escape empties the field before it closes the layer.
        if (query) { event.preventDefault(); clear(); }
        return;
      default: return;
    }
    event.preventDefault();
    if (next === undefined) return;
    setGliding(false);
    setCursor(next);
  }

  function hover(event: PointerEvent, index: number) {
    // Rows scrolling under a resting pointer also send moves; those must not steal the highlight.
    if (event.clientX === pointer.current.x && event.clientY === pointer.current.y) return;
    pointer.current = { x: event.clientX, y: event.clientY };
    if (index === active || flat[index].disabled) return;
    setGliding(true);
    setCursor(index);
  }

  const away = reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: .98 };
  const count = flat.length === 0 ? "No results" : `${flat.length} ${flat.length === 1 ? "result" : "results"}`;
  return (
    <div ref={layer} className={css.layer}>
      <motion.div className={css.scrim} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: .14 }} />
      <motion.div ref={panel} role="dialog" aria-modal="true" aria-label={label} className={cx(css.panel, className)}
        initial={away} animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ ...away, transition: { duration: .1 } }}
        transition={reduced ? { duration: .1 } : { ...springs.move, opacity: { duration: .14 } }}>
        <div className={css.search}>
          <HugeiconsIcon icon={Search01Icon} {...glyph} size={18} />
          <input ref={input} data-autofocus className={css.input} role="combobox" aria-label={label}
            aria-autocomplete="list" aria-expanded={flat.length > 0} aria-controls={`${uid}-list`}
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"
            placeholder={placeholder} value={query} onChange={event => type(event.target.value)} onKeyDown={keys} />
          {query && <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>}
          <Button variant="ghost" size="sm" iconOnly aria-label={`Close ${label.toLowerCase()}`} onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
          </Button>
        </div>

        <motion.div className={css.frame} initial={false} animate={{ height }}
          transition={reduced ? { duration: 0 } : springs.move}>
          <motion.div ref={list} layoutScroll className={css.list}>
            <div id={`${uid}-list`} role="listbox" aria-label="Results">
              {groups.map(group => (
                <div key={group.name} role="group" aria-label={group.name} className={css.group}>
                  <div className={css.heading} aria-hidden="true">{group.name}</div>
                  {group.hits.map(({ item, index, spans }) => (
                    <div key={item.id} id={optionId(index)} role="option" className={css.option}
                      aria-selected={index === active} aria-disabled={item.disabled || undefined}
                      onPointerMove={event => hover(event, index)}
                      onPointerDown={event => event.preventDefault()}
                      onClick={() => { if (!item.disabled) onRun(item); }}>
                      {index === active && <motion.span className={css.highlight} layoutId={`${uid}-highlight`}
                        layoutDependency={active} style={{ borderRadius: 12 }}
                        transition={reduced || !gliding ? { duration: 0 } : springs.snap} />}
                      <span className={css.icon} aria-hidden="true">
                        {item.icon ?? <HugeiconsIcon icon={CommandIcon} {...glyph} />}
                      </span>
                      <span className={css.copy}>
                        <span className={css.label}><Marked text={item.label} spans={spans} /></span>
                        {item.description && <span className={css.description}>{item.description}</span>}
                      </span>
                      {item.shortcut && (
                        <span className={css.keys}>{item.shortcut.map(key => <kbd key={key}>{key}</kbd>)}</span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            {flat.length === 0 && (
              <StatePanel size="sm" live="off" title={query ? `No results for “${query}”` : "No commands yet"}
                icon={<HugeiconsIcon icon={Search01Icon} {...glyph} size={20} />}
                description={query ? "Try a shorter or different word." : undefined} />
            )}
          </motion.div>
        </motion.div>

        <div className={css.footer} aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> Move</span>
          <span><kbd>↵</kbd> Run</span>
          <span><kbd>Esc</kbd> {query ? "Clear" : "Close"}</span>
          <span className={css.count}>{count}</span>
        </div>
        <VisuallyHidden role="status">{query ? count : ""}</VisuallyHidden>
      </motion.div>
    </div>
  );
}

export function CommandPalette({
  items, open, defaultOpen = false, onOpenChange, onSelect, hotkey = false,
  label = "Command palette", placeholder = "Search commands", className
}: CommandPaletteProps) {
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const toggle = useRef(() => {});
  toggle.current = () => setShown(!shown);

  useEffect(() => {
    if (!hotkey) return;
    function key(event: globalThis.KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (!event.repeat) toggle.current();
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [hotkey]);

  return (
    <Portal>
      <AnimatePresence>
        {shown && <Palette key="palette" items={items} label={label} placeholder={placeholder} className={className}
          onClose={() => setShown(false)} onRun={item => { setShown(false); onSelect?.(item); }} />}
      </AnimatePresence>
    </Portal>
  );
}

export default CommandPalette;
