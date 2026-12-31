/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type ReactNode
} from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon, ArrowRight01Icon, ArrowUp01Icon, Cancel01Icon, Copy01Icon, Route01Icon, Tick02Icon, UnfoldLessIcon, UnfoldMoreIcon
} from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, useRoving, VisuallyHidden, useReducedMotion } from "./core";
import { SearchField } from "./SearchField";
import css from "./JsonViewer.module.css";

export type JsonViewerKind = "object" | "array" | "string" | "number" | "boolean" | "null" | "other";
export type JsonViewerCopy = { kind: "value" | "path"; path: string; text: string };

export type JsonViewerProps = {
  /** Any JSON value. */
  data: unknown;
  /** Accessible name of the tree. */
  label?: string;
  /** Name of the root in paths, as in event.items[0].id. */
  rootName?: string;
  /** How many levels are open at first. 1 opens the root only. */
  defaultDepth?: number;
  /** Paths of the open branches. */
  expanded?: string[];
  onExpandedChange?: (paths: string[]) => void;
  searchable?: boolean;
  copyable?: boolean;
  /** Children shown at a time in a long array or object. */
  pageSize?: number;
  onCopy?: (copy: JsonViewerCopy) => void;
  maxHeight?: number | string;
  flush?: boolean;
  className?: string;
};

type Entry = {
  name: string | number | null; path: string; value: unknown; kind: JsonViewerKind;
  level: number; position: number; count: number; parent: string | null;
};
type Line = Entry & { key: string; more?: { left: number; from: number } };
type Trail = { path: string; index: number }[];
type Match = { path: string; trail: Trail };

function kindOf(value: unknown): JsonViewerKind {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  const type = typeof value;
  return type === "object" || type === "string" || type === "number" || type === "boolean" ? type : "other";
}
const step = (path: string, name: string | number) =>
  typeof name === "number" ? `${path}[${name}]` : /^[A-Za-z_$][\w$]*$/.test(name) ? `${path}.${name}` : `${path}[${JSON.stringify(name)}]`;
function childrenOf(value: unknown): [string | number, unknown][] {
  if (Array.isArray(value)) return value.map((item, index) => [index, item]);
  return value !== null && typeof value === "object" ? Object.entries(value) : [];
}
const isBranch = (value: unknown) =>
  value !== null && typeof value === "object" && (Array.isArray(value) ? value.length : Object.keys(value).length) > 0;
const printed = (value: unknown) => typeof value === "string" ? JSON.stringify(value) : String(value);
function serialise(value: unknown): string {
  if (typeof value === "string") return value;
  try { return JSON.stringify(value, null, 2) ?? String(value); } catch { return String(value); }
}
function sizeOf(value: unknown, kind: JsonViewerKind) {
  const size = childrenOf(value).length, word = kind === "array" ? "item" : "key";
  return `${size} ${word}${size === 1 ? "" : "s"}`;
}

/** Visits every value depth first. `see` returns false to skip what is below. A value that contains itself is not entered again. */
function visit(
  value: unknown, path: string,
  see: (at: { path: string; name: string | number | null; value: unknown; trail: Trail }) => boolean | void,
  name: string | number | null = null, trail: Trail = [], above: unknown[] = []
) {
  if (see({ path, name, value, trail }) === false || !isBranch(value) || above.includes(value)) return;
  childrenOf(value).forEach(([key, child], index) =>
    visit(child, step(path, key), see, key, [...trail, { path, index }], [...above, value]));
}
function branches(data: unknown, root: string, depth: number) {
  const out: string[] = [];
  visit(data, root, ({ path, value, trail }) => {
    if (trail.length >= depth) return false;
    if (isBranch(value)) out.push(path);
  });
  return out;
}
function findMatches(data: unknown, root: string, text: string): Match[] {
  const out: Match[] = [];
  if (text) visit(data, root, ({ path, name, value, trail }) => {
    const inName = typeof name === "string" && name.toLowerCase().includes(text);
    const inValue = !(value !== null && typeof value === "object") && printed(value).toLowerCase().includes(text);
    if (inName || inValue) out.push({ path, trail });
  });
  return out;
}

export function JsonViewer({
  data, label = "JSON", rootName = "root", defaultDepth = 1, expanded, onExpandedChange, searchable = true, copyable = true,
  pageSize = 50, onCopy, maxHeight = 420, flush = false, className
}: JsonViewerProps) {
  const uid = useId();
  const calm = useReducedMotion() ?? false;
  const tree = useRef<HTMLDivElement>(null);
  const searchBox = useRef<HTMLDivElement>(null);
  const [initial] = useState(() => branches(data, rootName, defaultDepth));
  const [openPaths, setOpenPaths] = useControllable(expanded, initial, onExpandedChange);
  const [limits, setLimits] = useState<Record<string, number>>({});
  const [current, setCurrent] = useState(rootName);
  const [query, setQuery] = useState("");
  const [match, setMatch] = useState(0);
  const [copied, setCopied] = useState<{ id: string; ok: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const rove = useRoving({ selector: "[role='treeitem']:not([inert])", loop: false });
  useEffect(() => () => clearTimeout(timer.current), []);

  const open = useMemo(() => new Set(openPaths), [openPaths]);
  const term = query.trim().toLowerCase();

  const lines = useMemo(() => {
    const out: Line[] = [];
    const walk = (entry: Entry) => {
      out.push({ ...entry, key: entry.path });
      if (!open.has(entry.path) || !isBranch(entry.value)) return;
      const kids = childrenOf(entry.value), limit = limits[entry.path] ?? pageSize;
      const below = { level: entry.level + 1, count: kids.length, parent: entry.path };
      kids.slice(0, limit).forEach(([name, value], index) =>
        walk({ ...below, name, value, path: step(entry.path, name), kind: kindOf(value), position: index + 1 }));
      if (kids.length > limit) {
        out.push({ ...below, key: `${entry.path}/more`, name: null, value: null, path: entry.path, kind: entry.kind, position: limit + 1, more: { left: kids.length - limit, from: limit } });
      }
    };
    walk({ name: null, path: rootName, value: data, kind: kindOf(data), level: 0, position: 1, count: 1, parent: null });
    return out;
  }, [data, rootName, open, limits, pageSize]);

  const matches = useMemo(() => findMatches(data, rootName, term), [data, rootName, term]);
  const allPaths = useMemo(() => branches(data, rootName, Infinity), [data, rootName]);

  const rowOf = (key: string) => tree.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);
  const focusRow = (key: string | null | undefined) => { if (key != null) rowOf(key)?.focus(); };

  // Opens every branch above a match and pages far enough to show it.
  function reveal(list: Match[], index: number) {
    const target = list[index];
    setMatch(index);
    if (!target) return;
    const missing = target.trail.map(part => part.path).filter(path => !open.has(path));
    if (missing.length) setOpenPaths([...openPaths, ...missing]);
    setLimits(now => {
      const next = { ...now };
      for (const part of target.trail) next[part.path] = Math.max(next[part.path] ?? pageSize, Math.ceil((part.index + 1) / pageSize) * pageSize);
      return next;
    });
    setCurrent(target.path);
  }
  function search(text: string) {
    setQuery(text);
    reveal(findMatches(data, rootName, text.trim().toLowerCase()), 0);
  }
  const hop = (by: number) => reveal(matches, (match + by + matches.length) % matches.length);

  const currentMatch = matches[match]?.path;
  useEffect(() => {
    if (!currentMatch) return;
    // Rows unfold for a moment after a branch opens, so aim again once they have settled.
    const aim = () => {
      const box = tree.current, row = rowOf(currentMatch);
      if (!box || !row) return;
      const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
      if (top < box.scrollTop + 8 || top > box.scrollTop + box.clientHeight - 44) {
        box.scrollTo({ top: top - box.clientHeight / 2 + 15, behavior: calm ? "auto" : "smooth" });
      }
    };
    aim();
    const later = setTimeout(aim, 260);
    return () => clearTimeout(later);
  }, [currentMatch, calm]);

  async function copy(kind: "value" | "path", line: Pick<Entry, "path" | "value">, id: string) {
    const text = kind === "path" ? line.path : serialise(line.value);
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setCopied({ id, ok: true });
      onCopy?.({ kind, path: line.path, text });
    } catch {
      setCopied({ id, ok: false });
    }
    timer.current = setTimeout(() => setCopied(null), 1600);
  }
  const copyIcon = (id: string, rest: typeof Copy01Icon) => copied?.id === id ? (copied.ok ? Tick02Icon : Cancel01Icon) : rest;

  function press(line: Line) {
    if (line.more) {
      const { from } = line.more;
      const parent = lines.find(item => item.key === line.parent);
      const first = childrenOf(parent?.value)[from];
      setLimits(now => ({ ...now, [line.path]: from + pageSize }));
      if (first) {
        const path = step(line.path, first[0]);
        setCurrent(path);
        requestAnimationFrame(() => focusRow(path));
      }
      return;
    }
    setCurrent(line.key);
    if (isBranch(line.value)) setOpenPaths(open.has(line.path) ? openPaths.filter(item => item !== line.path) : [...openPaths, line.path]);
  }

  function key(event: KeyboardEvent<HTMLDivElement>) {
    const index = lines.findIndex(item => item.key === (event.target as HTMLElement).dataset.key);
    const line = lines[index];
    if (!line) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "c") {
      if (!copyable || line.more || window.getSelection()?.toString()) return;
      event.preventDefault();
      const kind = event.shiftKey ? "path" : "value";
      void copy(kind, line, `${line.key}:${kind}`);
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const branch = !line.more && isBranch(line.value), isOpen = branch && open.has(line.path);
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (branch && !isOpen) press(line);
      else if (isOpen) focusRow(lines[index + 1]?.key);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (isOpen) press(line); else focusRow(line.parent);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      press(line);
    } else if (event.key === "/" && searchable) {
      event.preventDefault();
      searchBox.current?.querySelector("input")?.focus();
    } else rove(event);
  }
  function searchKey(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).tagName !== "INPUT") return;
    if (event.key === "Enter" && matches.length) {
      event.preventDefault();
      hop(event.shiftKey ? -1 : 1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      focusRow(active.key);
    }
  }

  const active = lines.find(line => line.key === current) ?? lines[0];
  // Very long trees open at once instead of unfolding row by row.
  const quick = calm || lines.length > 300;
  const mark = (text: string): ReactNode => {
    const at = term ? text.toLowerCase().indexOf(term) : -1;
    return at < 0 ? text : <>{text.slice(0, at)}<mark className={css.mark}>{text.slice(at, at + term.length)}</mark>{text.slice(at + term.length)}</>;
  };

  return (
    <div className={cx(css.root, flush && css.flush, className)}>
      <div className={css.toolbar}>
        {searchable && (
          <div ref={searchBox} className={css.search} onKeyDown={searchKey}>
            <SearchField value={query} onChange={search} label={`Search ${label}`} placeholder="Search keys and values" />
          </div>
        )}
        {term !== "" && (
          <div className={css.group}>
            <span role="status">{matches.length ? `${match + 1} of ${matches.length}` : "No matches"}</span>
            <button type="button" className={css.tool} aria-label="Previous match" disabled={matches.length < 2} onClick={() => hop(-1)}>
              <HugeiconsIcon icon={ArrowUp01Icon} {...glyph} />
            </button>
            <button type="button" className={css.tool} aria-label="Next match" disabled={matches.length < 2} onClick={() => hop(1)}>
              <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} />
            </button>
          </div>
        )}
        <div className={css.group}>
          <button type="button" className={css.tool} aria-label="Expand all" title="Expand all" onClick={() => setOpenPaths(allPaths)}>
            <HugeiconsIcon icon={UnfoldMoreIcon} {...glyph} />
          </button>
          <button type="button" className={css.tool} aria-label="Collapse all" title="Collapse all" onClick={() => { setOpenPaths(allPaths.slice(0, 1)); setCurrent(rootName); }}>
            <HugeiconsIcon icon={UnfoldLessIcon} {...glyph} />
          </button>
        </div>
      </div>
      <div ref={tree} role="tree" aria-label={label} className={css.tree} style={{ maxHeight }} onKeyDown={key}>
        <AnimatePresence initial={false}>
          {lines.map(line => {
            const branch = !line.more && isBranch(line.value), isOpen = branch && open.has(line.path);
            const chosen = line.key === active.key;
            const name = line.name === null ? rootName : String(line.name);
            const composite = line.kind === "object" || line.kind === "array";
            const [left, right] = line.kind === "array" ? "[]" : "{}";
            const next = line.more ? Math.min(pageSize, line.more.left) : 0;
            return (
              <JsonLine
                key={line.key}
                line={line}
                quick={quick}
                expanded={branch ? isOpen : undefined}
                chosen={chosen}
                label={line.more ? `Show ${next} more, ${line.more.left} left`
                  : `${name}: ${composite ? `${line.kind}, ${sizeOf(line.value, line.kind)}` : printed(line.value)}`}
                onFocus={() => setCurrent(line.key)}
                onPress={() => press(line)}
              >
                {chosen && <motion.span layoutId={`${uid}-current`} className={css.highlight} style={{ borderRadius: 9 }} transition={quick ? { duration: 0 } : springs.move} />}
                <span className={css.arrow} data-open={isOpen || undefined}>
                  {branch && <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} size={14} strokeWidth={1.8} />}
                </span>
                {line.more ? (
                  <span className={css.more}>Show {next} more <i>{line.more.left} left</i></span>
                ) : (
                  <>
                    <span className={css.name} data-index={typeof line.name === "number" || undefined}>
                      {typeof line.name === "string" ? mark(name) : name}<i>:</i>
                    </span>
                    {composite ? (
                      <span className={css.size}>{left}{branch && !isOpen && "…"}{!isOpen && right}<i>{sizeOf(line.value, line.kind)}</i></span>
                    ) : (
                      <span className={css.value} data-kind={line.kind} title={typeof line.value === "string" && line.value.length > 24 ? line.value : undefined}>
                        {mark(printed(line.value))}
                      </span>
                    )}
                    {copyable && (
                      <span className={css.actions} onClick={event => event.stopPropagation()}>
                        {(["value", "path"] as const).map(kind => {
                          const id = `${line.key}:${kind}`;
                          return (
                            <button key={kind} type="button" tabIndex={-1} aria-label={`Copy ${kind} of ${name}`} title={`Copy ${kind}`}
                              data-state={copied?.id === id ? (copied.ok ? "done" : "failed") : undefined}
                              onClick={() => { focusRow(line.key); void copy(kind, line, id); }}>
                              <HugeiconsIcon icon={copyIcon(id, kind === "value" ? Copy01Icon : Route01Icon)} {...glyph} size={14} />
                            </button>
                          );
                        })}
                      </span>
                    )}
                  </>
                )}
              </JsonLine>
            );
          })}
        </AnimatePresence>
      </div>
      <div className={css.foot}>
        <code>{active.path}</code>
        <span>{active.kind}</span>
        {copyable && (
          <button type="button" className={css.tool} aria-label="Copy path" title="Copy path" onClick={() => copy("path", active, "foot")}>
            <HugeiconsIcon icon={copyIcon("foot", Copy01Icon)} {...glyph} />
          </button>
        )}
      </div>
      <VisuallyHidden role="status">{copied ? (copied.ok ? "Copied" : "Couldn't copy") : ""}</VisuallyHidden>
    </div>
  );
}

function JsonLine({ line, quick, expanded, chosen, label, onFocus, onPress, children }: {
  line: Line; quick: boolean; expanded?: boolean; chosen: boolean; label: string;
  onFocus: () => void; onPress: () => void; children: ReactNode;
}) {
  const present = useIsPresent();
  return (
    <motion.div
      role="treeitem"
      data-key={line.key}
      inert={!present}
      aria-label={label}
      aria-level={line.level + 1}
      aria-posinset={line.position}
      aria-setsize={line.count}
      aria-expanded={expanded}
      aria-selected={chosen}
      tabIndex={chosen ? 0 : -1}
      className={css.line}
      data-press={expanded !== undefined || !!line.more || undefined}
      style={{ "--level": line.level } as CSSProperties}
      initial={quick ? false : { height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={quick ? { duration: 0 } : { height: springs.move, opacity: { duration: .14 } }}
      onFocus={event => { if (event.target === event.currentTarget) onFocus(); }}
      onClick={onPress}
    >
      <div className={css.inner} role="presentation">{children}</div>
    </motion.div>
  );
}

export default JsonViewer;
