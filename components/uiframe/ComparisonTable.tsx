/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MinusSignIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { CtaSectionAction, type CtaSectionActionConfig } from "./CtaSectionAction";
import { Segmented } from "./Field";
import { Switch } from "./Switch";
import { cx, glyph, springs, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import css from "./ComparisonTable.module.css";

export type ComparisonTableColumn = {
  id: string;
  name: string;
  caption?: ReactNode;
  /** Marks the option the table argues for. It gets the tinted column and the action. */
  highlight?: boolean;
};
/** true = included, false = not included, "partial" = partly, any other text is shown as is. */
export type ComparisonTableValue = boolean | "partial" | (string & {}) | { value: boolean | "partial" | (string & {}); note: string };
export type ComparisonTableRow = {
  id: string;
  feature: string;
  hint?: ReactNode;
  /** By column id. A missing value counts as not included. */
  values: Readonly<Record<string, ComparisonTableValue>>;
};
export type ComparisonTableSection = { id: string; title: string; rows: readonly ComparisonTableRow[] };

export type ComparisonTableProps = {
  title?: ReactNode;
  description?: ReactNode;
  columns: readonly ComparisonTableColumn[];
  sections: readonly ComparisonTableSection[];
  /** Hides rows where every shown option has the same value. */
  differencesOnly?: boolean;
  defaultDifferencesOnly?: boolean;
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void;
  /** The other option shown when there is only room for two. */
  compareWith?: string;
  defaultCompareWith?: string;
  onCompareWithChange?: (id: string) => void;
  /** Shown under the highlighted column. */
  action?: CtaSectionActionConfig;
  /** Height of a fixed site header, so the column names stop below it. */
  stickyTop?: number;
  /** Scrolls the rows inside the block instead of the page. */
  maxHeight?: number | string;
  className?: string;
};

const unpack = (value: ComparisonTableValue | undefined) =>
  typeof value === "object" ? value : { value: value ?? false, note: undefined };

function Half({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={css.half} aria-hidden="true">
      <circle cx="8" cy="8" r="6.2" /><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4Z" />
    </svg>
  );
}

function Mark({ value }: { value: ComparisonTableValue | undefined }) {
  const { value: kind, note } = unpack(value);
  if (typeof kind === "string" && kind !== "partial") {
    return <span className={css.mark}><span className={css.text}>{kind}</span>{note && <span className={css.remark}>{note}</span>}</span>;
  }
  return (
    <span className={css.mark}>
      {kind === true ? <HugeiconsIcon icon={Tick02Icon} {...glyph} size={18} strokeWidth={1.8} className={css.yes} />
        : kind === "partial" ? <Half /> : <HugeiconsIcon icon={MinusSignIcon} {...glyph} className={css.no} />}
      <VisuallyHidden>{kind === true ? "Included" : kind === "partial" ? "Partly included" : "Not included"}</VisuallyHidden>
      {note && <span className={css.remark}>{note}</span>}
    </span>
  );
}

const fold = { shut: { height: 0, opacity: 0 }, open: { height: "auto", opacity: 1 } };

/** Options side by side, feature by feature. When there is no room for every option the table keeps the
 *  highlighted one and lets the reader pick which other to hold it against, so it never scrolls sideways. */
export function ComparisonTable({
  title = "Compare your options", description, columns, sections,
  differencesOnly, defaultDifferencesOnly = false, onDifferencesOnlyChange,
  compareWith, defaultCompareWith, onCompareWithChange,
  action, stickyTop = 0, maxHeight, className
}: ComparisonTableProps) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  // Unknown until measured. Until then the stylesheet picks the phone layout, so server markup never shows squeezed columns.
  const [narrow, setNarrow] = useState<boolean | null>(null);
  const own = columns.find(column => column.highlight) ?? columns[0];
  const others = columns.filter(column => column !== own);
  const [trimmed, setTrimmed] = useControllable(differencesOnly, defaultDifferencesOnly, onDifferencesOnlyChange);
  const [rival, setRival] = useControllable(compareWith, defaultCompareWith ?? others[0]?.id ?? "", onCompareWithChange);

  const comfortable = 200 + columns.length * 110;
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const watch = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < comfortable));
    watch.observe(node);
    return () => watch.disconnect();
  }, [comfortable]);

  const scrolls = maxHeight !== undefined;
  // Rows fade out above the bottom edge while more of them are below it.
  const [more, setMore] = useState(false);
  useEffect(() => {
    const node = view.current;
    if (!node || !scrolls) return;
    const check = () => setMore(node.scrollHeight - node.clientHeight - node.scrollTop > 1);
    const watch = new ResizeObserver(check);
    watch.observe(node);
    if (node.firstElementChild) watch.observe(node.firstElementChild);
    node.addEventListener("scroll", check, { passive: true });
    return () => { watch.disconnect(); node.removeEventListener("scroll", check); };
  }, [scrolls]);

  const paired = narrow && others.length > 1;
  const shown = paired ? columns.filter(column => column === own || column.id === rival) : columns;
  const groups = sections.map(section => ({
    ...section,
    rows: trimmed ? section.rows.filter(row => new Set(shown.map(column => String(unpack(row.values[column.id]).value))).size > 1) : section.rows
  }));
  const total = groups.reduce((sum, group) => sum + group.rows.length, 0);
  const spare = (column: ComparisonTableColumn) => (narrow === null && column !== own && column.id !== rival) || undefined;
  const band = (column: ComparisonTableColumn) => column === own || undefined;
  const spring = reduced ? { duration: 0 } : springs.settle;

  return (
    <section ref={root} className={cx(css.root, className)} data-unmeasured={narrow === null || undefined} aria-labelledby={`${id}-title`}>
      <header className={css.head}>
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        <Switch checked={trimmed} onChange={setTrimmed} label="Only differences" />
      </header>

      {(paired || (narrow === null && others.length > 1)) && (
        <div className={css.picker}>
          <Segmented label={`Compare ${own.name} with`} value={rival} onChange={setRival}
            options={others.map(column => ({ value: column.id, label: column.name }))} />
        </div>
      )}

      <div ref={view} className={cx(css.view, scrolls && css.scrolls)} data-more={(scrolls && more) || undefined} style={{ maxHeight, "--top": `${scrolls ? 0 : stickyTop}px` } as CSSProperties}
        {...(scrolls ? { tabIndex: 0, role: "region", "aria-labelledby": `${id}-title` } : null)}>
        <table className={css.table} aria-labelledby={`${id}-title`}>
          <colgroup><col className={css.first} />{shown.map(column => <col key={column.id} data-spare={spare(column)} />)}</colgroup>
          <thead>
            <tr>
              <td><VisuallyHidden>Feature</VisuallyHidden></td>
              {shown.map(column => (
                <th key={column.id} scope="col" data-own={band(column)} data-spare={spare(column)}>
                  <span className={css.name}>{column.name}</span>
                  {column.caption && <span className={css.caption}>{column.caption}</span>}
                </th>
              ))}
            </tr>
          </thead>
          {groups.map(group => group.rows.length > 0 && (
            <tbody key={group.id}>
              <tr className={css.group}>
                <th scope="rowgroup">{group.title}</th>
                {shown.map(column => <td key={column.id} data-own={band(column)} data-spare={spare(column)} />)}
              </tr>
              <AnimatePresence initial={false}>
                {group.rows.map(row => (
                  <motion.tr key={row.id} className={css.row} initial="shut" animate="open" exit="shut">
                    <th scope="row">
                      <motion.div className={css.fold} variants={fold} transition={spring}>
                        <div className={css.feature}>
                          <span>{row.feature}</span>
                          {row.hint && <span className={css.hint}>{row.hint}</span>}
                        </div>
                      </motion.div>
                    </th>
                    {shown.map(column => (
                      <td key={column.id} data-own={band(column)} data-spare={spare(column)}>
                        <motion.div className={css.fold} variants={fold} transition={spring}><Mark value={row.values[column.id]} /></motion.div>
                      </td>
                    ))}
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          ))}
          {total === 0 && (
            <tbody><tr><td className={css.none} colSpan={shown.length + 1}>These options have the same features.</td></tr></tbody>
          )}
          <tfoot>
            <tr>
              <td />
              {shown.map(column => (
                <td key={column.id} data-own={band(column)} data-spare={spare(column)}>
                  {column === own && action && !narrow && <CtaSectionAction action={action} size="sm" />}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className={css.foot}>
        <p className={css.legend} aria-hidden="true">
          <span><HugeiconsIcon icon={Tick02Icon} {...glyph} className={css.yes} />Included</span>
          <span><Half size={14} />Partly</span>
          <span><HugeiconsIcon icon={MinusSignIcon} {...glyph} size={14} className={css.no} />Not included</span>
        </p>
        {action && narrow !== false && <CtaSectionAction action={action} className={css.wide} />}
      </div>
      <VisuallyHidden role="status">{trimmed ? `${total} ${total === 1 ? "row differs" : "rows differ"}` : ""}</VisuallyHidden>
    </section>
  );
}

export default ComparisonTable;
