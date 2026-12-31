/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Badge } from "./Badge";
import { IconMorph } from "./IconMorph";
import { Switch } from "./Switch";
import { Tabs } from "./Tabs";
import { cx, springs, useControllable, useIsoLayoutEffect, useReducedMotion, VisuallyHidden } from "./core";
import css from "./PlanMatrix.module.css";

export type PlanMatrixPlan = {
  id: string;
  name: string;
  /** Line under the name, such as "$24 per seat". */
  price?: ReactNode;
  /** Short word beside the name, such as "Suggested". The plan's column is tinted with it. */
  badge?: string;
  /** Stays in view with the plan names while the rows scroll. Usually a small button. */
  action?: ReactNode;
};
/** true = included, false = not included, any text is shown as it is. */
export type PlanMatrixValue = boolean | string;
export type PlanMatrixRow = {
  id: string;
  label: string;
  hint?: ReactNode;
  /** By plan id. A missing plan counts as not included. */
  values: Readonly<Record<string, PlanMatrixValue>>;
};
export type PlanMatrixGroup = {
  id: string;
  label: string;
  rows: readonly PlanMatrixRow[];
  /** Groups start open unless this is false. */
  defaultOpen?: boolean;
};
export type PlanMatrixProps = {
  /** Two to five plans, cheapest first. */
  plans: readonly PlanMatrixPlan[];
  groups: readonly PlanMatrixGroup[];
  /** Accessible name of the table. */
  label?: string;
  /** Folds away the rows that are the same in every plan. */
  differencesOnly?: boolean;
  defaultDifferencesOnly?: boolean;
  onDifferencesOnlyChange?: (differencesOnly: boolean) => void;
  /** The plan shown when there is only room for one. Starts on the plan with a badge, or the first. */
  plan?: string;
  defaultPlan?: string;
  onPlanChange?: (id: string) => void;
  /** Height of a fixed site header, so the plan names stop below it: pixels, or a CSS length such as "var(--header)". */
  stickyTop?: number | string;
  /** No edge, radius or background, for use inside another surface. Set --plan-matrix-face to that surface's colour. */
  flush?: boolean;
  className?: string;
};

/** Under this width one plan is shown at a time. The container query in the stylesheet uses the same number. */
const roomy = 560;
const tick = "M5 12.6L9.8 17.4L19 7", dash = "M7 12L12 12L17 12";

const valueOf = (row: PlanMatrixRow, plan: PlanMatrixPlan): PlanMatrixValue => row.values[plan.id] || false;
const differs = (row: PlanMatrixRow, plans: readonly PlanMatrixPlan[]) => new Set(plans.map(plan => valueOf(row, plan))).size > 1;

/** Content that takes the place of what stood there before. What leaves can no longer be read or pressed. */
function Face({ className, children }: { className?: string; children: ReactNode }) {
  const present = useIsPresent();
  const calm = useReducedMotion();
  return (
    <motion.span className={className} inert={!present}
      initial={{ opacity: 0, y: calm ? 0 : 4 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: calm ? 0 : .09 } }}
      transition={calm ? { duration: 0 } : { duration: .18, ease: [.22, 1, .36, 1] }}>
      {children}
    </motion.span>
  );
}

function Value({ value, reserve }: { value: PlanMatrixValue; reserve?: readonly PlanMatrixValue[] }) {
  const calm = useReducedMotion();
  const text = typeof value === "string";
  return (
    <span className={css.stack}>
      {/* Every plan's text holds its place, so switching plans never changes the height of a row. */}
      {reserve?.map((other, index) => typeof other === "string" && <span key={index} className={css.sizer} aria-hidden="true">{other}</span>)}
      <AnimatePresence initial={false}>
        <Face key={text ? `text ${value}` : "mark"} className={css.face}>
          {text ? value : (
            <>
              <svg className={css.mark} data-on={value || undefined} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <motion.path initial={false} animate={{ d: value ? tick : dash }} transition={calm ? { duration: 0 } : springs.move} />
              </svg>
              <VisuallyHidden>{value ? "Included" : "Not included"}</VisuallyHidden>
            </>
          )}
        </Face>
      </AnimatePresence>
    </span>
  );
}

function PlanHead({ plan }: { plan: PlanMatrixPlan }) {
  return (
    <>
      <span className={css.name}>{plan.name}{plan.badge && <Badge tone="blue" size="sm" title={plan.badge}>{plan.badge}</Badge>}</span>
      <span className={css.price}>{plan.price}</span>
      <span className={css.action}>{plan.action}</span>
    </>
  );
}

/** Every feature of every plan. The plan names and their buttons stay in view, groups fold, and the rows all plans share
 *  can be folded away. Where the columns would get too narrow it shows one plan and its marks redraw as you switch. */
export function PlanMatrix({
  plans, groups, label = "Compare plans", differencesOnly, defaultDifferencesOnly = false, onDifferencesOnlyChange,
  plan, defaultPlan, onPlanChange, stickyTop = 0, flush = false, className
}: PlanMatrixProps) {
  const uid = useId();
  const calm = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  // Unknown until measured. Until then every plan is in the markup and the container query hides what does not fit.
  const [narrow, setNarrow] = useState<boolean | null>(null);
  const [trimmed, setTrimmed] = useControllable(differencesOnly, defaultDifferencesOnly, onDifferencesOnlyChange);
  const [chosen, setChosen] = useControllable(plan, defaultPlan ?? (plans.find(item => item.badge) ?? plans[0])?.id ?? "", onPlanChange);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  useIsoLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => { if (node.clientWidth) setNarrow(node.clientWidth < roomy); };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  const current = plans.find(item => item.id === chosen) ?? plans[0];
  const shown = narrow && current ? [current] : plans;
  const spare = (item: PlanMatrixPlan) => (narrow === null && item !== current) || undefined;
  // While one plan is shown its cells stay in place, so a tick can turn into a dash instead of being swapped.
  const cellKey = (item: PlanMatrixPlan) => narrow ? "shown" : item.id;
  const sections = groups.map(group => ({
    ...group, open: toggled[group.id] ?? group.defaultOpen ?? true,
    kept: trimmed ? group.rows.filter(row => differs(row, plans)) : group.rows
  }));
  const total = groups.reduce((sum, group) => sum + group.rows.length, 0);
  const left = sections.reduce((sum, group) => sum + group.kept.length, 0);

  const shut = { height: 0, opacity: 0 }, open = { height: "auto", opacity: 1 };
  const fold = { initial: shut, animate: open, exit: shut, transition: calm ? { duration: 0 } : { ...springs.settle, opacity: { duration: .16 } } };

  return (
    <div ref={root} className={cx(css.root, flush && css.flush, className)}
      style={{ "--plans": plans.length, "--top": typeof stickyTop === "number" ? `${stickyTop}px` : stickyTop } as CSSProperties}>
      <div className={css.tools}>
        {narrow !== false && (
          <Tabs className={css.picker} stretch label="Plan to show" value={current?.id} onChange={setChosen}
            items={plans.map(item => ({ value: item.id, label: item.name }))} tabIdPrefix={uid} panelId={`${uid}-view`} />
        )}
        <span className={css.count} role="status">
          {trimmed ? `${left} of ${total} differ` : `${total} ${total === 1 ? "feature" : "features"}`}
        </span>
        <Switch checked={trimmed} onChange={setTrimmed} label="Only differences" />
      </div>

      <div id={`${uid}-view`} className={css.view} {...(narrow ? { role: "tabpanel", "aria-labelledby": `${uid}-${current?.id}` } : null)}>
        {/* The columns are painted once, behind the rows, so tint and highlight run through the group headings too. */}
        <div className={css.columns} aria-hidden="true">
          {plans.map((item, index) => <span key={item.id} data-col={index} data-tinted={!!item.badge || undefined} />)}
        </div>
        {/* The rows are laid out as grids, which drops native table semantics in browsers, so the roles are explicit. */}
        <table className={css.table} role="table" aria-label={label}>
          <thead role="rowgroup" className={css.head}>
            <tr role="row" className={css.plans}>
              <th role="columnheader" scope="col" className={css.corner}>Features</th>
              {shown.map(item => (
                <th key={cellKey(item)} role="columnheader" scope="col" className={css.plan} data-col={plans.indexOf(item)}
                  data-tinted={!!item.badge || undefined} data-spare={spare(item)}>
                  {narrow
                    ? <AnimatePresence initial={false}><Face key={item.id} className={css.about}><PlanHead plan={item} /></Face></AnimatePresence>
                    : <span className={css.about}><PlanHead plan={item} /></span>}
                </th>
              ))}
            </tr>
          </thead>
          {sections.map(group => [
            <tbody key={group.id} role="rowgroup" className={css.group}>
              <tr role="row">
                <th role="rowheader" scope="rowgroup" colSpan={shown.length + 1}>
                  <button type="button" className={css.toggle} aria-expanded={group.open} aria-controls={group.open ? `${uid}-${group.id}-rows` : undefined}
                    onClick={() => setToggled({ ...toggled, [group.id]: !group.open })}>
                    <IconMorph name="chevron" pointing="right" turn={90} active={group.open} />
                    <span>{group.label}</span>
                    <span className={css.tally}>{trimmed ? `${group.kept.length} of ${group.rows.length}` : group.rows.length}</span>
                  </button>
                </th>
              </tr>
            </tbody>,
            <AnimatePresence key={`${group.id}-rows`} initial={false}>
              {group.open && (
                <motion.tbody id={`${uid}-${group.id}-rows`} role="rowgroup" aria-label={group.label} className={css.rows} {...fold}>
                  <AnimatePresence initial={false}>
                    {group.kept.map(row => (
                      <motion.tr key={row.id} role="row" className={css.row} {...fold}>
                        <th role="rowheader" scope="row" className={css.feature}>
                          <span>{row.label}</span>
                          {row.hint && <span className={css.hint}>{row.hint}</span>}
                        </th>
                        {shown.map(item => (
                          <td key={cellKey(item)} role="cell" className={css.value} data-col={plans.indexOf(item)}
                            data-tinted={!!item.badge || undefined} data-spare={spare(item)}>
                            <Value value={valueOf(row, item)} reserve={narrow ? plans.map(other => valueOf(row, other)) : undefined} />
                          </td>
                        ))}
                      </motion.tr>
                    ))}
                    {group.rows.length > 0 && group.kept.length === 0 && (
                      <motion.tr key="same" role="row" className={css.same} {...fold}>
                        <td role="cell" colSpan={shown.length + 1}>The same in every plan.</td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </motion.tbody>
              )}
            </AnimatePresence>
          ])}
        </table>
      </div>
    </div>
  );
}

export default PlanMatrix;
