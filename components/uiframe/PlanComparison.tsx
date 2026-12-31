/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Segmented } from "./Field";
import { Switch } from "./Switch";
import { cx, glyph, springs, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import css from "./PlanComparison.module.css";

export type PlanComparisonBilling = "monthly" | "yearly";
export type PlanComparisonPlan = {
  id: string;
  name: string;
  description?: string;
  /** Price per month under each billing period, or text such as "Custom". */
  price: Record<PlanComparisonBilling, number> | string;
  /** Short marker beside the name, for example "Suggested". Also gives the plan the primary button. */
  badge?: string;
  disabled?: boolean;
};
export type PlanComparisonFeature = {
  id: string;
  label: string;
  icon?: ReactNode;
  /** By plan id: true or false for included or not, or the amount as text. A missing plan reads as not included. */
  values: Record<string, string | boolean>;
};
export type PlanComparisonProps = {
  /** Two to four plans, cheapest first. */
  plans: readonly PlanComparisonPlan[];
  features: readonly PlanComparisonFeature[];
  heading?: string;
  description?: ReactNode;
  /** ISO 4217 code. */
  currency?: string;
  locale?: string;
  /** Printed after each number. */
  unit?: string;
  billing?: PlanComparisonBilling;
  defaultBilling?: PlanComparisonBilling;
  onBillingChange?: (billing: PlanComparisonBilling) => void;
  /** The chosen plan id. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (planId: string | null) => void;
  /** Features shown before "Show all". */
  initialCount?: number;
  footnote?: ReactNode;
  className?: string;
};

const billingOptions = [{ value: "monthly", label: "Monthly" }, { value: "yearly", label: "Yearly" }] as const;

/** Counts to its new value and always ends on it exactly. Assistive tech reads only the final number. */
function Count({ value, format }: { value: number; format: (value: number) => string }) {
  const reduced = useReducedMotion();
  const node = useRef<HTMLSpanElement>(null);
  const from = useRef(value);
  const print = useRef(format);
  print.current = format;
  useEffect(() => {
    if (!node.current) return;
    if (reduced || from.current === value) { from.current = value; node.current.textContent = print.current(value); return; }
    const run = animate(from.current, value, {
      duration: .32, ease: [.22, 1, .36, 1],
      onUpdate: next => {
        from.current = next;
        if (node.current) node.current.textContent = print.current(Math.round(next));
      },
      onComplete: () => { from.current = value; if (node.current) node.current.textContent = print.current(value); }
    });
    return () => run.stop();
  }, [value, reduced]);
  const [first] = useState(() => format(value));
  return <><span ref={node} aria-hidden="true">{first}</span><VisuallyHidden>{format(value)}</VisuallyHidden></>;
}

function Value({ value }: { value: string | boolean | undefined }) {
  if (value === true) return <span className={css.included}><HugeiconsIcon icon={Tick02Icon} {...glyph} />Included</span>;
  if (!value) return <span className={css.missing}>Not included</span>;
  return value;
}

export function PlanComparison({
  plans, features, heading = "Compare plans", description, currency = "USD", locale = "en-US", unit = "per seat / month",
  billing, defaultBilling = "monthly", onBillingChange, value, defaultValue = null, onChange,
  initialCount = 5, footnote, className
}: PlanComparisonProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const [period, setPeriod] = useControllable(billing, defaultBilling, onBillingChange);
  const [chosen, setChosen] = useControllable<string | null>(value, defaultValue, onChange);
  const [onlyDifferent, setOnlyDifferent] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const money = (amount: number) => new Intl.NumberFormat(locale, {
    style: "currency", currency, minimumFractionDigits: Number.isInteger(amount) ? 0 : 2
  }).format(amount);
  const differs = (feature: PlanComparisonFeature) => new Set(plans.map(plan => feature.values[plan.id] || false)).size > 1;
  const matching = onlyDifferent ? features.filter(differs) : features;
  const rows = expanded ? matching : matching.slice(0, initialCount);
  // The saving is worked out from the prices given, so the line can never disagree with them.
  const priced = plans.flatMap(plan => typeof plan.price === "string" ? [] : [plan.price]);
  const saving = Math.max(0, ...priced.map(price => price.monthly ? Math.round((1 - price.yearly / price.monthly) * 100) : 0));
  const selected = plans.find(plan => plan.id === chosen);
  const still = { duration: 0 };

  return (
    <section className={cx(css.root, className)} aria-labelledby={`${uid}-title`} data-plans={plans.length}
      style={{ "--plans": plans.length } as React.CSSProperties}>
      <div className={css.intro}>
        <div className={css.lead}>
          <h2 id={`${uid}-title`} className={css.title}>{heading}</h2>
          {description && <p className={css.description}>{description}</p>}
        </div>
        {priced.length > 0 && (
          <div className={css.billing}>
            <Segmented label="Billing period" value={period} options={billingOptions}
              onChange={next => setPeriod(next as PlanComparisonBilling)} />
            {saving > 0 && <small>{period === "yearly" ? `Up to ${saving}% less than monthly` : "Billed month to month"}</small>}
          </div>
        )}
      </div>

      <div className={css.filter}>
        <span role="status">{matching.length} {matching.length === 1 ? "feature" : "features"}</span>
        <Switch checked={onlyDifferent} onChange={setOnlyDifferent} label="Differences only" />
      </div>

      {/* The rows are laid out as grids, which drops native table semantics in browsers, so the roles are explicit. */}
      <table className={css.table} role="table" aria-labelledby={`${uid}-title`}>
        <thead role="rowgroup">
          <tr role="row" className={css.plans}>
            <th role="columnheader" scope="col" className={css.corner}>Features</th>
            {plans.map(plan => {
              const active = plan.id === chosen;
              return (
                <th key={plan.id} role="columnheader" scope="col" className={css.plan} data-chosen={active || undefined}>
                  <span className={css.about}>
                    <span className={css.name}>{plan.name}{plan.badge && <Badge tone="blue">{plan.badge}</Badge>}</span>
                    {plan.description && <span className={css.note}>{plan.description}</span>}
                  </span>
                  <span className={css.price}>
                    {typeof plan.price === "string"
                      ? <span className={css.amount}>{plan.price}</span>
                      : <><span className={css.amount}><Count value={plan.price[period]} format={money} /></span>
                          <span className={css.unit}>{unit}</span></>}
                  </span>
                  <Button size="sm" className={css.choose} disabled={plan.disabled} aria-pressed={active}
                    variant={active || (!selected && plan.badge) ? "primary" : "secondary"}
                    onClick={() => setChosen(active ? null : plan.id)}>
                    {active && <HugeiconsIcon icon={Tick02Icon} {...glyph} />}
                    <span>{active ? "Selected" : "Select"}<VisuallyHidden> {plan.name}</VisuallyHidden></span>
                  </Button>
                  {active && <motion.span className={css.rail} layoutId={`${uid}-rail`} layoutDependency={chosen}
                    transition={reduced ? still : springs.move} />}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody role="rowgroup" id={`${uid}-rows`}>
          <AnimatePresence initial={false}>
            {rows.map(feature => (
              <motion.tr key={feature.id} role="row" className={css.row}
                initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                transition={reduced ? still : { height: springs.move, opacity: { duration: .18 } }}>
                <th role="rowheader" scope="row" className={css.feature}>{feature.icon}<span>{feature.label}</span></th>
                {plans.map(plan => (
                  <td key={plan.id} role="cell" className={css.value} data-chosen={plan.id === chosen || undefined}>
                    <Value value={feature.values[plan.id]} />
                  </td>
                ))}
              </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
      {matching.length === 0 && <p className={css.same}>These plans include the same features.</p>}

      {(footnote || matching.length > initialCount) && (
        <div className={css.footer}>
          <span>{footnote}</span>
          {matching.length > initialCount && (
            <Button variant="ghost" size="sm" aria-expanded={expanded} aria-controls={`${uid}-rows`}
              onClick={() => setExpanded(!expanded)}>
              {expanded ? "Show fewer" : `Show all ${matching.length}`}
              <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} data-up={expanded || undefined} />
            </Button>
          )}
        </div>
      )}
      <VisuallyHidden role="status">{selected ? `${selected.name} selected` : ""}</VisuallyHidden>
    </section>
  );
}

export default PlanComparison;
