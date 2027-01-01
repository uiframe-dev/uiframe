/* UIFrame. MIT licence. */
"use client";

import {
  useMemo, useRef, useState,
  type CSSProperties, type KeyboardEvent, type ReactNode
} from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, ArrowDown01Icon, ArrowRight01Icon, ArrowUp01Icon, ArrowUpDownIcon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, useIsoLayoutEffect, useRoving, VisuallyHidden, useReducedMotion } from "./core";
import css from "./TreeTable.module.css";

export type TreeTableRow<T> = {
  /** Unique across the whole tree. */
  id: string;
  data: T;
  children?: TreeTableRow<T>[];
  /** Children exist but are not here yet. They are fetched through `loadChildren` on first expand. */
  hasChildren?: boolean;
};

export type TreeTableColumn<T> = {
  id: string;
  header: string;
  cell: (data: T) => ReactNode;
  /** Makes the column sortable. Rows are sorted among their siblings, so the hierarchy holds. */
  sortValue?: (data: T) => string | number | null | undefined;
  /** A CSS grid track such as "96px" or "minmax(0, 2fr)". */
  width?: string;
  align?: "start" | "end";
  /** Below this container width the value moves into a caption line under the row name. */
  foldBelow?: number;
};

export type TreeTableSort = { column: string; direction: "asc" | "desc" };

export type TreeTableProps<T> = {
  rows: TreeTableRow<T>[];
  /** The first column holds the tree. */
  columns: TreeTableColumn<T>[];
  /** Accessible name of the table. */
  label: string;
  /** Plain text name of a row, used for its checkbox and for announcements. */
  rowLabel: (data: T) => string;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Adds checkboxes. Checking a parent checks everything under it. */
  selectable?: boolean;
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  sort?: TreeTableSort | null;
  defaultSort?: TreeTableSort | null;
  onSortChange?: (sort: TreeTableSort | null) => void;
  /** Fetches the children of a row marked `hasChildren`. A rejection shows a retry row. */
  loadChildren?: (row: TreeTableRow<T>) => Promise<TreeTableRow<T>[]>;
  /** Called when a row without children is clicked or gets Enter. */
  onOpen?: (row: TreeTableRow<T>) => void;
  /** Caps the height; the header stays pinned while rows scroll. */
  maxHeight?: number | string;
  /** Shown when there are no rows. */
  empty?: ReactNode;
  flush?: boolean;
  className?: string;
};

type Mark = "on" | "mixed" | "off";
type Line<T> = {
  key: string; kind: "row" | "loading" | "error"; row: TreeTableRow<T>; parent: string | null;
  level: number; position: number; count: number;
};

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function TreeTable<T>({
  rows, columns, label, rowLabel, expanded, defaultExpanded = [], onExpandedChange,
  selectable = false, selected, defaultSelected = [], onSelectedChange,
  sort, defaultSort = null, onSortChange, loadChildren, onOpen, maxHeight, empty = "Nothing to show",
  flush = false, className
}: TreeTableProps<T>) {
  const calm = useReducedMotion() ?? false;
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [openIds, setOpenIds] = useControllable(expanded, defaultExpanded, onExpandedChange);
  const [pickedIds, setPickedIds] = useControllable(selected, defaultSelected, onSelectedChange);
  const [order, setOrder] = useControllable<TreeTableSort | null>(sort, defaultSort, onSortChange);
  const [fetched, setFetched] = useState<Record<string, TreeTableRow<T>[]>>({});
  const [status, setStatus] = useState<Record<string, "loading" | "error">>({});
  const [visited, setVisited] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [width, setWidth] = useState(Infinity);
  const rove = useRoving({ selector: "[data-line]:not([inert])", loop: false, typeahead: true });

  // Read before the first paint: a narrow table must not show its wide columns for a moment.
  useIsoLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    setWidth(node.clientWidth);
    const watch = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const open = useMemo(() => new Set(openIds), [openIds]);
  const kidsOf = (row: TreeTableRow<T>) => row.children ?? fetched[row.id];
  const isParent = (row: TreeTableRow<T>) => (kidsOf(row)?.length ?? 0) > 0 || (!kidsOf(row) && !!row.hasChildren);

  const lines = useMemo(() => {
    const by = order && columns.find(column => column.id === order.column)?.sortValue;
    const arrange = (list: TreeTableRow<T>[]) => {
      if (!order || !by) return list;
      const sign = order.direction === "asc" ? 1 : -1;
      return [...list].sort((a, b) => {
        const x = by(a.data), y = by(b.data);
        // Rows without a value stay last in both directions.
        if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
        return sign * (typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y)));
      });
    };
    const out: Line<T>[] = [];
    const walk = (list: TreeTableRow<T>[], level: number, parent: string | null) => arrange(list).forEach((row, index) => {
      out.push({ key: row.id, kind: "row", row, parent, level, position: index + 1, count: list.length });
      if (!open.has(row.id)) return;
      const kids = kidsOf(row), state = status[row.id];
      if (kids) walk(kids, level + 1, row.id);
      else if (state) out.push({ key: `${row.id}/${state}`, kind: state, row, parent: row.id, level: level + 1, position: 1, count: 1 });
    });
    walk(rows, 1, null);
    return out;
  }, [rows, columns, order, open, fetched, status]);

  // A parent's mark always follows its children, so a half-checked branch can never read as checked.
  const marks = useMemo(() => {
    const picked = new Set(pickedIds), out = new Map<string, Mark>();
    const read = (row: TreeTableRow<T>): Mark => {
      const states = kidsOf(row)?.map(read);
      const mark: Mark = !states?.length ? (picked.has(row.id) ? "on" : "off")
        : states.every(state => state === "on") ? "on" : states.every(state => state === "off") ? "off" : "mixed";
      out.set(row.id, mark);
      return mark;
    };
    rows.forEach(read);
    return out;
  }, [rows, fetched, pickedIds]);

  function settle(leaves: Set<string>) {
    const ids: string[] = [];
    const read = (row: TreeTableRow<T>): boolean => {
      const kids = kidsOf(row);
      const on = kids?.length ? kids.map(read).every(Boolean) : leaves.has(row.id);
      if (on) ids.push(row.id);
      return on;
    };
    rows.forEach(read);
    setPickedIds(ids);
  }
  function spread(row: TreeTableRow<T>, on: boolean, into: Set<string>) {
    if (on) into.add(row.id); else into.delete(row.id);
    kidsOf(row)?.forEach(kid => spread(kid, on, into));
  }
  function pick(row: TreeTableRow<T>) {
    const next = new Set([...marks].filter(([, mark]) => mark === "on").map(([id]) => id));
    spread(row, marks.get(row.id) !== "on", next);
    settle(next);
  }
  const all = [...marks.values()];
  const allOn = all.length > 0 && all.every(mark => mark === "on");
  function pickAll() {
    const next = new Set<string>();
    if (!allOn) rows.forEach(row => spread(row, true, next));
    settle(next);
  }

  // The selection may change while rows load, so the fetch reads the newest one when it lands.
  const latest = useRef({ marks, pickedIds });
  latest.current = { marks, pickedIds };
  async function fetchKids(row: TreeTableRow<T>) {
    if (!loadChildren || kidsOf(row) || status[row.id] === "loading") return;
    setStatus(now => ({ ...now, [row.id]: "loading" }));
    try {
      const kids = await loadChildren(row);
      setFetched(now => ({ ...now, [row.id]: kids }));
      setStatus(({ [row.id]: _done, ...rest }) => rest);
      if (latest.current.marks.get(row.id) === "on" && kids.length) {
        const add: string[] = [];
        const collect = (list: TreeTableRow<T>[]) => list.forEach(kid => { add.push(kid.id); collect(kid.children ?? []); });
        collect(kids);
        setPickedIds([...latest.current.pickedIds, ...add]);
      }
      setMessage(`${kids.length} ${kids.length === 1 ? "row" : "rows"} loaded under ${rowLabel(row.data)}`);
    } catch {
      setStatus(now => ({ ...now, [row.id]: "error" }));
      setMessage(`Couldn't load the rows under ${rowLabel(row.data)}`);
    }
  }
  function toggle(row: TreeTableRow<T>) {
    if (open.has(row.id)) { setOpenIds(openIds.filter(id => id !== row.id)); return; }
    setOpenIds([...openIds, row.id]);
    void fetchKids(row);
  }
  function focusLine(key: string | null) {
    if (key !== null) body.current?.querySelector<HTMLElement>(`[data-line="${CSS.escape(key)}"]`)?.focus();
  }
  function activate(line: Line<T>) {
    if (line.kind === "error") {
      // The retry row is about to be replaced, so focus goes back to its parent first.
      focusLine(line.row.id);
      void fetchKids(line.row);
    } else if (line.kind === "row") {
      if (isParent(line.row)) toggle(line.row); else onOpen?.(line.row);
    }
  }

  function key(event: KeyboardEvent<HTMLDivElement>) {
    const index = lines.findIndex(line => line.key === (event.target as HTMLElement).dataset.line);
    if (index < 0) return;
    const line = lines[index], { row } = line;
    const parent = line.kind === "row" && isParent(row), isOpen = parent && open.has(row.id);
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a" && selectable) { event.preventDefault(); pickAll(); return; }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (parent && !isOpen) toggle(row);
      else if (isOpen && lines[index + 1]?.level > line.level) focusLine(lines[index + 1].key);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (isOpen) toggle(row); else focusLine(line.parent);
    } else if (event.key === "Enter") {
      event.preventDefault();
      activate(line);
    } else if (event.key === " ") {
      event.preventDefault();
      if (line.kind === "error") activate(line);
      else if (selectable && line.kind === "row") pick(row);
    } else if (event.key === "PageDown" || event.key === "PageUp") {
      event.preventDefault();
      focusLine(lines[Math.max(0, Math.min(lines.length - 1, index + (event.key === "PageDown" ? 10 : -10)))].key);
    } else if (event.key === "*") {
      event.preventDefault();
      const peers = lines.filter(other => other.kind === "row" && other.parent === line.parent && isParent(other.row));
      setOpenIds([...new Set([...openIds, ...peers.map(peer => peer.row.id)])]);
      peers.forEach(peer => void fetchKids(peer.row));
    } else rove(event);
  }

  const foldedAt = (width: number) => columns.slice(1).filter(column => column.foldBelow !== undefined && width < column.foldBelow);
  // Until the width is known a short table is drawn twice, folded and whole, and the style sheet shows the one that fits.
  const unknown = width === Infinity && lines.length <= 60 && foldedAt(0).length > 0;
  const kept = useRef<"folded" | "whole" | null>(null);
  if (width !== Infinity) kept.current ??= foldedAt(width).length ? "folded" : "whole";
  const current = lines.find(line => line.key === visited) ?? lines[0];

  function cycle(column: TreeTableColumn<T>) {
    const next: TreeTableSort | null = order?.column !== column.id ? { column: column.id, direction: "asc" }
      : order.direction === "asc" ? { column: column.id, direction: "desc" } : null;
    setOrder(next);
    setMessage(next ? `Sorted by ${column.header}, ${next.direction === "asc" ? "ascending" : "descending"}` : "Sorting removed");
  }

  const table = (width: number, name: "folded" | "whole" | null) => {
    const folded = foldedAt(width), shown = columns.filter(column => !folded.includes(column));
    const template = [
      ...(selectable ? ["var(--check)"] : []),
      ...shown.map((column, index) => column.width ?? (index ? "minmax(0, 1fr)" : "minmax(0, 2fr)"))
    ].join(" ");
    return (
      <div key={name} className={css.scroll} data-first={unknown ? name : undefined} style={{ maxHeight, "--columns": template } as CSSProperties}>
        <div role="treegrid" aria-label={label} aria-multiselectable={selectable || undefined}>
          <div role="rowgroup" className={css.head}>
            <div role="row" className={css.columns}>
              {selectable && (
                <div role="columnheader" className={css.pick}>
                  <Check mark={allOn ? "on" : all.some(mark => mark !== "off") ? "mixed" : "off"} label="Select all rows" onChange={pickAll} tabbable />
                </div>
              )}
              {shown.map((column, index) => {
                const direction = order?.column === column.id ? order.direction : null;
                return (
                  <div
                    key={column.id}
                    role="columnheader"
                    className={cx(css.header, index === 0 && css.first)}
                    data-align={column.align}
                    aria-sort={!column.sortValue ? undefined : direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
                  >
                    {column.sortValue ? (
                      <button type="button" className={css.sort} data-active={direction ?? undefined} onClick={() => cycle(column)}>
                        <span>{column.header}</span>
                        <HugeiconsIcon icon={!direction ? ArrowUpDownIcon : direction === "asc" ? ArrowUp01Icon : ArrowDown01Icon} {...glyph} size={14} />
                      </button>
                    ) : <span>{column.header}</span>}
                  </div>
                );
              })}
            </div>
          </div>
          <div ref={unknown ? undefined : body} role="rowgroup" className={css.body} onKeyDown={key}>
            <AnimatePresence initial={false}>
              {lines.map(line => {
                const { row } = line;
                const plain = line.kind === "row";
                const parent = plain && isParent(row);
                const mark = marks.get(row.id) ?? "off";
                return (
                  <TableLine
                    key={line.key}
                    line={line}
                    calm={calm}
                    sorting={order ? `${order.column} ${order.direction}` : ""}
                    tabbable={current?.key === line.key}
                    expanded={parent ? open.has(row.id) : undefined}
                    selected={selectable && plain ? mark === "on" : undefined}
                    clickable={parent || line.kind === "error" || (plain && !!onOpen)}
                    onFocus={() => setVisited(line.key)}
                    onPress={() => activate(line)}
                  >
                    {selectable && (
                      <div role="gridcell" className={css.pick} onClick={event => event.stopPropagation()}>
                        {plain && <Check mark={mark} label={`Select ${rowLabel(row.data)}`} onChange={() => { pick(row); focusLine(line.key); }} />}
                      </div>
                    )}
                    <div
                      role="gridcell"
                      className={css.tree}
                      style={{ "--level": line.level - 1 } as CSSProperties}
                      aria-colspan={plain ? undefined : shown.length}
                      data-wide={!plain || undefined}
                    >
                      {Array.from({ length: line.level - 1 }, (_, index) => (
                        <i key={index} className={css.guide} style={{ "--at": index } as CSSProperties}
                          data-active={(visited !== null && index === line.level - 2 && line.parent === current?.parent) || undefined} />
                      ))}
                      <span className={css.arrow} data-open={(parent && open.has(row.id)) || undefined}>
                        {parent && <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} size={14} strokeWidth={1.8} />}
                      </span>
                      {line.kind === "loading" ? (
                        <span className={css.pending}><i className={css.spinner} />Loading</span>
                      ) : line.kind === "error" ? (
                        <span className={css.pending} data-tone="danger">
                          <HugeiconsIcon icon={AlertCircleIcon} {...glyph} />
                          <span>Couldn't load. <u>Try again</u></span>
                        </span>
                      ) : (
                        <span className={css.name}>
                          <span className={css.main}>{columns[0].cell(row.data)}</span>
                          {folded.length > 0 && (
                            <span className={css.caption}>
                              {folded.map(column => (
                                <span key={column.id}><VisuallyHidden>{column.header}: </VisuallyHidden>{column.cell(row.data)}</span>
                              ))}
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                    {plain && shown.slice(1).map(column => (
                      <div key={column.id} role="gridcell" className={css.cell} data-align={column.align}><span>{column.cell(row.data)}</span></div>
                    ))}
                  </TableLine>
                );
              })}
            </AnimatePresence>
            {!rows.length && <div role="row"><div role="gridcell" className={css.empty}>{empty}</div></div>}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div ref={root} className={cx(css.root, flush && css.flush, className)}>
      {unknown ? [table(0, "folded"), table(Infinity, "whole")] : table(width, kept.current)}
      <VisuallyHidden role="status">{message}</VisuallyHidden>
    </div>
  );
}

function TableLine<T>({ line, calm, sorting, tabbable, expanded, selected, clickable, onFocus, onPress, children }: {
  line: Line<T>; calm: boolean; sorting: string; tabbable: boolean; expanded?: boolean; selected?: boolean; clickable: boolean;
  onFocus: () => void; onPress: () => void; children: ReactNode;
}) {
  // A row that is folding away is inert, so arrow keys never land on it.
  const present = useIsPresent();
  return (
    <motion.div
      role="row"
      data-line={line.key}
      inert={!present}
      tabIndex={tabbable ? 0 : -1}
      aria-level={line.level}
      aria-posinset={line.position}
      aria-setsize={line.count}
      aria-expanded={expanded}
      aria-selected={selected}
      className={css.line}
      data-clickable={clickable || undefined}
      // Rows glide to their new place when the sort changes, and only then.
      layout={calm ? false : "position"}
      layoutDependency={sorting}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={calm ? { duration: 0 } : { height: springs.move, layout: springs.move, opacity: { duration: .14 } }}
      onFocus={event => { if (event.target === event.currentTarget) onFocus(); }}
      onClick={event => {
        // Links and buttons inside a cell keep their own behaviour.
        if (!(event.target as HTMLElement).closest("a,button,input,select,textarea")) onPress();
      }}
    >
      <div className={css.columns} role="presentation">{children}</div>
    </motion.div>
  );
}

function Check({ mark, label, onChange, tabbable = false }: { mark: Mark; label: string; onChange: () => void; tabbable?: boolean }) {
  return (
    <label className={css.check}>
      <input
        type="checkbox"
        aria-label={label}
        tabIndex={tabbable ? 0 : -1}
        checked={mark === "on"}
        // HTML has no word for half checked, so the style sheet reads it here until the script has set it.
        data-mixed={mark === "mixed" || undefined}
        ref={node => { if (node) node.indeterminate = mark === "mixed"; }}
        onChange={onChange}
      />
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d={mark === "mixed" ? "M4.5 8h7" : "m4.5 8.2 2.3 2.3 4.7-5"} /></svg>
    </label>
  );
}

export default TreeTable;
