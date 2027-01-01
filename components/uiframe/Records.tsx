/* UIFrame. MIT licence. */
"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent as PressEvent, type ReactNode } from "react";
import { useReducedMotion } from "./core";
import { motion } from "motion/react";
import { ArrowUp02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import css from "./Records.module.css";

export type Order = { key: string; direction: "desc" | "asc" };
export type RecordColumn<T> = {
  key: string;
  label: string;
  width?: string | number;
  numeric?: boolean;
  sortable?: boolean;
  render?: (value: unknown, row: T) => ReactNode;
};

export type RecordsProps<T> = {
  columns: RecordColumn<T>[];
  rows: T[];
  rowKey: keyof T | ((row: T) => string);
  defaultSort?: Order;
  /** Controlled sort. Pair with manualSort when the server orders the rows. */
  sort?: Order;
  /** Rows arrive already ordered (server-side sorting): show the direction, never reorder locally. */
  manualSort?: boolean;
  onSortChange?: (order: Order) => void;
  /** Makes each row open a record: the first cell becomes a button and the whole row is clickable. */
  onRowOpen?: (row: T, key: string) => void;
  /** Key of the record that is open right now. */
  activeKey?: string | null;
  /** First load: placeholder rows instead of data. Pass a number to choose how many. */
  loading?: boolean | number;
  /** A newer answer is on its way: the current rows dim and a progress line runs. */
  busy?: boolean;
  /** Shown instead of rows: an empty, no-results or error panel. */
  placeholder?: ReactNode;
  footer?: ReactNode;
  /** No border, radius or background, for use inside another surface. */
  flush?: boolean;
  caption?: string;
  emptyMessage?: string;
  selectable?: boolean;
  defaultSelectedKeys?: string[];
  selectedKeys?: string[];
  onSelectionChange?: (selection: string[]) => void;
  /** Total matching rows across pages. Selection and Select all still apply to the visible page. */
  total?: number;
  itemName?: { one: string; other: string };
};

const compareText = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const read = <T,>(row: T, key: string) => row[key as keyof T];

function move(event: KeyboardEvent, heading: boolean) {
  const target = event.target as HTMLElement;
  const table = target.closest("table");
  if (!table || !target.matches("button[data-heading],input[data-mark],button[data-open]")) return;
  const marks = target.matches("input") || !table.querySelector("tbody button[data-open]");
  const entry = heading && event.key === "ArrowDown";
  const controls = Array.from(table.querySelectorAll<HTMLElement>(
    heading && !entry ? "thead input,thead button[data-heading]"
      : marks ? "tbody input[data-mark]" : "tbody button[data-open]"
  ));
  const pos = controls.indexOf(target);
  let next: HTMLElement | null;
  switch (event.key) {
    case "Home": next = controls[0]; break;
    case "End": next = controls.at(-1) ?? null; break;
    case heading ? "ArrowRight" : "ArrowDown": next = controls[pos + 1]; break;
    case heading ? "ArrowLeft" : "ArrowUp":
      next = !heading && !pos ? table.querySelector(marks ? "thead input" : "thead button[data-heading]") : controls[pos - 1];
      break;
    default: if (!entry) return;
      next = controls[0];
  }
  event.preventDefault();
  next?.focus();
}

function Mark({ label, checked, partial = false, change }: {
  label: string; checked: boolean; partial?: boolean; change: (range: boolean) => void;
}) {
  return (
    <label className={css.control} onClick={event => event.stopPropagation()}>
      <input type="checkbox" aria-label={label} data-mark="" checked={checked} data-mixed={partial || undefined}
        ref={node => { if (node) node.indeterminate = partial; }}
        onKeyDown={event => {
          if (event.key === "Enter") {
            event.preventDefault();
            change(event.shiftKey);
          }
        }}
        onChange={event => change((event.nativeEvent as MouseEvent).shiftKey)} />
      <svg viewBox="0 0 18 18" aria-hidden="true">
        <path d={partial ? "M5 9h8" : "M4.6 9.2 7.6 12 13.4 6"} />
      </svg>
    </label>
  );
}

export function Records<T extends object>({
  columns, rows, rowKey, defaultSort, sort: givenSort, manualSort = false, onSortChange, onRowOpen, activeKey,
  loading = false, busy = false, placeholder, footer, flush = false, selectable = false,
  selectedKeys, defaultSelectedKeys = [], onSelectionChange, caption = "Data table",
  emptyMessage = "No rows to show", total = rows.length, itemName = { one: "row", other: "rows" }
}: RecordsProps<T>) {
  const [localSort, setSort] = useState(defaultSort);
  const sort = givenSort ?? localSort;
  const waiting = loading !== false;
  const [localKeys, setLocalKeys] = useState(defaultSelectedKeys);
  const [message, announce] = useState("");
  const anchor = useRef<string | null>(null);
  const table = useRef<HTMLTableElement>(null);
  const reduced = useReducedMotion();
  // The count and the clear button only move when they change, never on the first paint.
  const started = useRef(false);
  useEffect(() => { started.current = true; }, []);
  // On a very narrow phone the headings scroll sideways: the one that orders the rows stays in view, and a cut end is marked.
  useEffect(() => {
    const line = table.current?.tHead?.rows[0];
    if (!line) return;
    const mark = () => {
      const rest = line.scrollWidth - line.clientWidth - line.scrollLeft;
      const cut = [line.scrollLeft > 1 && "start", rest > 1 && "end"].filter(Boolean).join(" ");
      if (cut) line.dataset.cut = cut;
      else delete line.dataset.cut;
    };
    const show = () => {
      const cell = line.querySelector("th:is([aria-sort=ascending],[aria-sort=descending])");
      if (cell && line.scrollWidth > line.clientWidth) {
        const box = cell.getBoundingClientRect(), view = line.getBoundingClientRect(), room = 24;
        if (box.right + room > view.right) line.scrollLeft += box.right + room - view.right;
        else if (box.left - room < view.left) line.scrollLeft += box.left - room - view.left;
      }
      mark();
    };
    const watch = new ResizeObserver(show);
    watch.observe(line);
    line.addEventListener("scroll", mark, { passive: true });
    return () => { watch.disconnect(); line.removeEventListener("scroll", mark); };
  }, [sort?.key]);
  const checked = new Set(selectedKeys ?? localKeys);
  const ordered = useMemo(() => {
    const list = rows.map(row => ({ row, id: typeof rowKey === "function" ? rowKey(row) : String(row[rowKey]) }));
    if (!sort || manualSort) return list;
    const sign = sort.direction === "desc" ? -1 : 1;
    return list.sort((a, b) => {
      const x = read(a.row, sort.key);
      const y = read(b.row, sort.key);
      if (x == null || y == null) return Number(x == null) - Number(y == null);
      return sign * (typeof x === "number" && typeof y === "number"
        ? x - y : compareText.compare(String(x), String(y)));
    });
  }, [rows, sort, rowKey, manualSort]);
  const count = ordered.filter(({ id }) => checked.has(id)).length;
  const all = count > 0 && count === rows.length;
  // An empty answer says nothing about a column, so its alignment stays what the last rows made it.
  const [sample, setSample] = useState(rows);
  if (rows.length && rows !== sample) setSample(rows);
  const fields = columns.map(field => ({
    ...field, numeric: field.numeric ?? (sample.length > 0 && sample.every(row => typeof read(row, field.key) === "number"))
  }));

  function commit(keys: string[], last: string | null = null) {
    anchor.current = last;
    if (selectedKeys === undefined) setLocalKeys(keys);
    onSelectionChange?.(keys);
    const selected = ordered.filter(({ id }) => keys.includes(id)).length;
    announce(selected ? `${selected} of ${rows.length} selected` : "Selection cleared");
  }

  function toggle(index: number, range: boolean) {
    const target = ordered[index].id;
    const start = range ? ordered.findIndex(item => item.id === anchor.current) : -1;
    const origin = start < 0 ? index : start;
    const next = new Set(checked);
    const remove = checked.has(target);
    for (let i = Math.min(index, origin); i <= Math.max(index, origin); i++) {
      if (remove) next.delete(ordered[i].id);
      else next.add(ordered[i].id);
    }
    commit([...next], ordered[origin].id);
  }

  // Shift extends the row selection, so the browser must not extend a text selection over the same rows.
  function press(event: PressEvent) {
    const target = event.target as Element;
    if (!selectable || !event.shiftKey || event.button !== 0) return;
    const mark = target.closest("tr")?.querySelector<HTMLInputElement>("input[data-mark]");
    const onMark = !!mark && !!target.closest("label")?.contains(mark);
    if (!mark || (!onMark && (onRowOpen || target.closest("a,button,input,textarea,select,label,[contenteditable]")))) return;
    event.preventDefault();
    mark.focus({ preventScroll: true });
  }

  // The clear button goes away with the selection, so focus moves on to Select all.
  function clear(scroll: boolean) {
    table.current?.querySelector<HTMLInputElement>("thead input[data-mark]")?.focus({ preventScroll: !scroll });
    commit([]);
  }

  function cellClass(col: RecordColumn<T>, index: number) {
    return [
      col.numeric && css.number,
      index === 0 && css.primary,
      col.key === sort?.key && css.active
    ].filter(Boolean).join(" ");
  }

  return (
    <div className={[css.records, flush && css.flush].filter(Boolean).join(" ")} onKeyDown={event => {
      if (event.key !== "Escape" || !count) return;
      // Handled here, so a drawer or dialog around the table stays open.
      event.preventDefault();
      if ((event.target as Element).closest("[data-clear]")) clear(true);
      else commit([]);
    }}>
      <div className={css.progress} data-on={busy && !waiting} aria-hidden="true" />
      <div className={css.scroll}>
        <table ref={table} className={[selectable && css.interactive, onRowOpen && css.openable].filter(Boolean).join(" ") || undefined}
          aria-busy={busy || waiting || undefined}
          style={{ tableLayout: columns.some(field => field.width != null) ? "fixed" : "auto" }}>
          <caption>{caption}</caption>
          <colgroup>
            {selectable && <col className={css.pick} />}
            {fields.map(field => <col key={field.key} style={{ width: field.width }} />)}
          </colgroup>
          <thead onKeyDown={event => move(event, true)}>
            <tr>
              {selectable && <th className={css.pick} scope="col">
                <Mark label="Select all" checked={all} partial={count > 0 && !all}
                  change={() => commit(all ? [] : ordered.map(item => item.id))} />
              </th>}
              {fields.map((field, index) => {
                const state = field.key !== sort?.key ? "none" : sort.direction === "asc" ? "ascending" : "descending";
                const flip = () => {
                  const next: Order = { key: field.key, direction: state === "ascending" ? "desc" : "asc" };
                  if (givenSort === undefined) setSort(next);
                  onSortChange?.(next);
                  announce(`${field.label}, ${next.direction === "asc" ? "ascending" : "descending"}`);
                };
                return <th scope="col" key={field.key} className={cellClass(field, index)}
                  aria-sort={field.sortable === false ? undefined : state}>
                  {field.sortable === false ? field.label :
                    <button type="button" data-heading="" onClick={flip}
                      aria-label={`Sort by ${field.label}${state === "none" ? "" : ", currently " + state}`}>
                      <span>{field.label}
                        <motion.i aria-hidden="true" initial={false}
                          animate={{ rotate: state === "descending" ? 180 : 0 }}
                          transition={{ duration: reduced ? 0 : .18 }}>
                          <HugeiconsIcon icon={ArrowUp02Icon} size={16} strokeWidth={1.75} />
                        </motion.i>
                      </span>
                    </button>}
                </th>;
              })}
            </tr>
          </thead>
          <tbody onMouseDown={press} onKeyDown={event => move(event, false)}>
            {waiting && Array.from({ length: loading === true ? 8 : Number(loading) }, (_, line) => (
              <tr key={"bone" + line} aria-hidden="true">
                {selectable && <td className={css.pick} />}
                {fields.map((field, index) => <td key={field.key} className={cellClass(field, index)}>
                  <span className={css.bone} style={{ width: 38 + ((line * 7 + index * 13) % 5) * 11 + "%" }} />
                </td>)}
              </tr>
            ))}
            {!waiting && !placeholder && ordered.map(({ row, id }, index) => (
              <motion.tr key={id} layout={reduced ? false : "position"}
                transition={{ type: "spring", stiffness: 430, damping: 38 }}
                aria-current={id === activeKey || undefined}
                className={[selectable && checked.has(id) && css.chosen, id === activeKey && css.current].filter(Boolean).join(" ") || undefined}
                onClick={event => {
                  if ((event.target as Element).closest("a,input,textarea,select,label,[contenteditable]")) return;
                  if (onRowOpen) onRowOpen(row, id);
                  else if (selectable && !(event.target as Element).closest("button")) {
                    // Focus follows the click, so the arrow keys and Escape carry on from this row.
                    event.currentTarget.querySelector<HTMLInputElement>("input[data-mark]")?.focus({ preventScroll: true });
                    toggle(index, event.shiftKey);
                  }
                }}>
                {selectable && <td className={css.pick}>
                  <Mark label={`Select ${fields.length ? read(row, fields[0].key) : id}`}
                    checked={checked.has(id)} change={range => toggle(index, range)} />
                </td>}
                {fields.map((field, index) => {
                  const value = read(row, field.key);
                  const content = field.render ? field.render(value, row) : String(value ?? "");
                  return <td key={field.key} className={cellClass(field, index)}>
                    {index === 0 && onRowOpen
                      ? <button type="button" data-open="" className={css.open} aria-expanded={id === activeKey}>{content}</button>
                      : content}
                  </td>;
                })}
              </motion.tr>
            ))}
            {!waiting && (placeholder || !ordered.length) && <tr><td className={css.empty} colSpan={columns.length + Number(selectable)}>
              {placeholder ?? emptyMessage}
            </td></tr>}
          </tbody>
        </table>
      </div>
      {selectable && <div className={css.summary}>
        <motion.span key={count} initial={started.current && { opacity: .25, y: reduced ? 0 : 6 }}
          animate={{ opacity: 1, y: 0 }} transition={{ duration: .16 }}>
          <b>{count || total}</b>{count ? "selected" : total === 1 ? itemName.one : itemName.other}
        </motion.span>
        {count > 0 && <motion.button type="button" data-clear="" onClick={event => clear(event.detail === 0)}
          initial={started.current && { opacity: 0, filter: reduced ? "blur(0px)" : "blur(2px)" }} animate={{ opacity: 1, filter: "blur(0px)" }}
          transition={{ duration: .15 }}>Clear selection</motion.button>}
      </div>}
      {footer && <div className={css.footer}>{footer}</div>}
      <span className={css.announce} role="status">{message}</span>
    </div>
  );
}

export default Records;
