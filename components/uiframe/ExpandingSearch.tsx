/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, Portal, springs, useAnchored, useDismiss, VisuallyHidden, useReducedMotion, useIsoLayoutEffect } from "./core";
import css from "./ExpandingSearch.module.css";

export type ExpandingSearchItem = {
  id: string;
  title: string;
  meta?: string;
  /** Results with the same group sit under one heading. */
  group?: string;
  icon?: ReactNode;
  /** Extra words that find this item. */
  keywords?: readonly string[];
};
export type ExpandingSearchProps = {
  /** Names the button, the field and the results, such as "Search projects". */
  label: string;
  items: readonly ExpandingSearchItem[];
  onSelect: (item: ExpandingSearchItem) => void;
  /** Shown before anything is typed, such as recent searches. */
  suggestions?: readonly ExpandingSearchItem[];
  suggestionsLabel?: string;
  placeholder?: string;
  /** For results that come from a server: pass new `items` as the query changes. */
  onQueryChange?: (query: string) => void;
  /** Shows a spinner while results are on their way. */
  busy?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Widest the field grows, never past its container. */
  expandedWidth?: number;
  maxResults?: number;
  /** Where the button sits. The field grows away from that edge. */
  anchor?: "start" | "center" | "end";
  emptyHint?: string;
  className?: string;
};

// One accented letter stays one character, so a match can be marked in the original text.
const fold = (text: string) => Array.from(text.toLowerCase(), char => char.normalize("NFD")[0]).join("");

function score(item: ExpandingSearchItem, term: string) {
  const title = fold(item.title);
  if (title.startsWith(term)) return 0;
  if (title.split(/[\s\-_/]+/).some(word => word.startsWith(term))) return 1;
  if (title.includes(term)) return 2;
  if (item.keywords?.some(word => fold(word).startsWith(term))) return 3;
  return item.meta && fold(item.meta).includes(term) ? 4 : -1;
}

function Marked({ text, term }: { text: string; term: string }) {
  const at = term ? fold(text).indexOf(term) : -1;
  if (at < 0) return <>{text}</>;
  const chars = Array.from(text);
  return <>{chars.slice(0, at).join("")}<mark>{chars.slice(at, at + term.length).join("")}</mark>{chars.slice(at + term.length).join("")}</>;
}

export function ExpandingSearch({
  label, items, onSelect, suggestions = [], suggestionsLabel = "Recent", placeholder = label, onQueryChange, busy = false,
  onExpandedChange, expandedWidth = 360, maxResults = 6, anchor = "end", emptyHint = "Try a shorter word or check the spelling.", className
}: ExpandingSearchProps) {
  const id = useId(), listId = `${id}-list`;
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [lane, setLane] = useState(expandedWidth);
  const root = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useIsoLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => setLane(node.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const term = fold(query.trim());
  const groups = useMemo(() => {
    if (!term) return suggestions.length ? [{ name: suggestionsLabel, rows: suggestions.slice(0, maxResults) }] : [];
    const best = items.map(item => ({ item, rank: score(item, term) })).filter(row => row.rank >= 0)
      .sort((a, b) => a.rank - b.rank).slice(0, maxResults).map(row => row.item);
    const map = new Map<string, ExpandingSearchItem[]>();
    for (const item of best) map.set(item.group ?? "", [...(map.get(item.group ?? "") ?? []), item]);
    return Array.from(map, ([name, rows]) => ({ name, rows }));
  }, [term, items, suggestions, suggestionsLabel, maxResults]);
  const flat = groups.flatMap(group => group.rows);
  const showing = open && (!!term || flat.length > 0);
  const chosen = flat[Math.min(active, flat.length - 1)];

  function search(next: string) {
    setQuery(next);
    setActive(0);
    onQueryChange?.(next);
  }
  function expand() {
    setOpen(true);
    onExpandedChange?.(true);
    // Focused in the same press, so phones bring up their keyboard.
    input.current?.removeAttribute("inert");
    input.current?.focus({ preventScroll: true });
  }
  function collapse(back: boolean) {
    if (!open) return;
    setOpen(false);
    if (query) search("");
    onExpandedChange?.(false);
    if (back) {
      button.current?.removeAttribute("inert");
      button.current?.focus({ preventScroll: true });
    }
  }
  function choose(item: ExpandingSearchItem) {
    collapse(true);
    onSelect(item);
  }

  const place = useAnchored(shell, panel, showing, { gap: 8, matchWidth: true, align: anchor });
  useDismiss(open, reason => collapse(reason === "escape"), [shell, panel]);
  useEffect(() => {
    if (showing) panel.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" });
  }, [showing, active]);

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      // The first Escape belongs to the text, the next one folds the field.
      event.preventDefault();
      if (query) search(""); else collapse(true);
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && flat.length) {
      event.preventDefault();
      setActive((Math.min(active, flat.length - 1) + (event.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (event.key === "Enter" && chosen && showing) {
      event.preventDefault();
      choose(chosen);
    }
  }
  function leave(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next && !shell.current?.contains(next) && !panel.current?.contains(next)) collapse(false);
  }

  const full = Math.max(38, Math.min(expandedWidth, lane));
  return (
    <div ref={root} className={cx(css.root, className)} data-anchor={anchor} role="search" aria-label={label}>
      <motion.div ref={shell} className={css.shell} data-open={open || undefined} initial={false} onBlur={leave}
        animate={{ width: open ? full : "var(--size)" }} transition={reduced ? { duration: 0 } : springs.move}>
        <button ref={button} type="button" className={css.trigger} aria-label={label} aria-expanded={open} inert={open} onClick={expand} />
        <span className={css.lead} aria-hidden="true">
          {busy && open ? <i className={css.spinner} /> : <HugeiconsIcon icon={Search01Icon} {...glyph} />}
        </span>
        <input ref={input} className={css.input} type="text" value={query} placeholder={placeholder} inert={!open}
          autoComplete="off" spellCheck={false} enterKeyHint="search" role="combobox" aria-label={label} aria-expanded={showing}
          aria-controls={showing ? listId : undefined} aria-autocomplete="list" aria-busy={busy || undefined}
          aria-activedescendant={showing && chosen ? `${id}-${chosen.id}` : undefined}
          onChange={event => search(event.target.value)} onKeyDown={keys} />
        {open && (
          <button type="button" className={css.clear} aria-label={query ? "Clear search" : "Close search"}
            onPointerDown={event => event.preventDefault()}
            onClick={() => { if (query) { search(""); input.current?.focus(); } else collapse(true); }}>
            <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />
          </button>
        )}
      </motion.div>
      <Portal>
        <AnimatePresence>
          {showing && (
            <motion.div ref={panel} className={css.panel} style={place.style}
              initial={{ opacity: 0, y: reduced ? 0 : -6 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: .1 } }} transition={reduced ? { duration: .1 } : springs.snap}
              onPointerDown={event => { if (event.pointerType === "mouse") event.preventDefault(); }}>
              {flat.length > 0 ? (
                <motion.div layoutScroll id={listId} role="listbox" aria-label={label} className={css.list} data-busy={busy || undefined}>
                  {groups.map((group, at) => (
                    <div key={group.name} role="group" aria-labelledby={group.name ? `${id}-g${at}` : undefined}>
                      {group.name && <div id={`${id}-g${at}`} className={css.head}>{group.name}</div>}
                      {group.rows.map(item => {
                        const on = item === chosen;
                        return (
                          <div key={item.id} id={`${id}-${item.id}`} role="option" aria-selected={on} data-active={on || undefined}
                            className={css.option} onPointerMove={() => { if (!on) setActive(flat.indexOf(item)); }} onClick={() => choose(item)}>
                            {on && (
                              <motion.span layoutId={`${id}-glow`} className={css.glow} aria-hidden="true" style={{ borderRadius: 14 }}
                                transition={reduced ? { duration: 0 } : springs.snap} />
                            )}
                            {item.icon && <span className={css.icon} aria-hidden="true">{item.icon}</span>}
                            <span className={css.words}>
                              <span className={css.title}><Marked text={item.title} term={term} /></span>
                              {item.meta && <span className={css.meta}>{item.meta}</span>}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </motion.div>
              ) : (
                <div className={css.empty}>
                  <p>{busy ? "Searching" : <>No results for “{query.trim()}”</>}</p>
                  {!busy && <span>{emptyHint}</span>}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
      <VisuallyHidden role="status">
        {!open || !term || busy ? "" : flat.length ? `${flat.length} ${flat.length === 1 ? "result" : "results"}` : "No results"}
      </VisuallyHidden>
    </div>
  );
}

export default ExpandingSearch;
