/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { VisuallyHidden, cx, glyph, springs, useControllable, useRoving, useReducedMotion } from "./core";
import css from "./OnboardingChecklist.module.css";

export type OnboardingChecklistStep = {
  id: string;
  title: string;
  description?: ReactNode;
  actionLabel?: string;
  /** Runs the step. When it returns or resolves the step is checked; when it throws the step stays open and shows why. */
  onAction?: () => void | Promise<void>;
};
export type OnboardingChecklistProps = {
  title: string;
  doneTitle?: string;
  steps: readonly OnboardingChecklistStep[];
  /** Ids of finished steps. */
  completed?: readonly string[];
  defaultCompleted?: readonly string[];
  onCompletedChange?: (completed: string[]) => void;
  /** Folds the card to its header. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
};

/** How long a finished step stays in place, checked, before it joins the completed group. */
const rest = 720;

function Fold({ open, children, className, ...props }: { open: boolean; children: ReactNode; className?: string } & { id?: string; role?: string; "aria-labelledby"?: string }) {
  const calm = !!useReducedMotion();
  return (
    <motion.div {...props} className={cx(css.fold, className)} inert={!open || undefined} initial={false}
      animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
      transition={calm ? { duration: 0 } : { ...springs.move, opacity: { duration: .16 } }}>
      {children}
    </motion.div>
  );
}

export function OnboardingChecklist({
  title, doneTitle = "You're all set", steps, completed, defaultCompleted = [], onCompletedChange,
  collapsed, defaultCollapsed = false, onCollapsedChange, className
}: OnboardingChecklistProps) {
  const calm = !!useReducedMotion();
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const roving = useRoving({ selector: "[data-step-title]", orientation: "vertical" });
  const [done, setDone] = useControllable<readonly string[]>(completed, defaultCompleted, next => onCompletedChange?.([...next]));
  const [hidden, setHidden] = useControllable(collapsed, defaultCollapsed, onCollapsedChange);
  const latest = useRef(done);
  latest.current = done;
  const carry = useRef(false);

  // Steps that have moved into the completed group. A finished step rests in place first, so its check can be seen.
  const [filed, setFiled] = useState<readonly string[]>(done);
  const [groupOpen, setGroupOpen] = useState(false);
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState<string | null>(null);
  const [fault, setFault] = useState<{ id: string; text: string } | null>(null);

  const isDone = (id: string) => done.includes(id);
  const count = steps.filter(step => isDone(step.id)).length;
  const finished = steps.length > 0 && count === steps.length;
  const waiting = steps.filter(step => !filed.includes(step.id) || !isDone(step.id));
  const group = steps.filter(step => filed.includes(step.id) && isDone(step.id));
  const next = steps.find(step => !isDone(step.id));
  const openId = chosen === undefined ? next?.id : chosen;

  useEffect(() => {
    if (!done.some(id => !filed.includes(id))) {
      if (filed.some(id => !done.includes(id))) setFiled(done);
      return;
    }
    const timer = window.setTimeout(() => {
      const at = document.activeElement;
      const leaving = at?.closest<HTMLElement>("[data-step]");
      // Focus follows on only when it was in the step and has not been moved somewhere else since.
      const lost = carry.current && (!at || at === document.body || done.includes(leaving?.dataset.step ?? ""));
      carry.current = false;
      setFiled(done);
      if (lost) requestAnimationFrame(() => {
        const heir = root.current?.querySelector<HTMLElement>("[data-waiting]:not([data-done]) [data-step-title]")
          ?? root.current?.querySelector<HTMLElement>("[data-group-toggle]");
        heir?.focus({ preventScroll: true });
      });
    }, calm ? 0 : rest);
    return () => window.clearTimeout(timer);
  }, [done, filed, calm]);

  function mark(id: string, value: boolean) {
    const ids = new Set(latest.current);
    carry.current = value && document.activeElement?.closest<HTMLElement>("[data-step]")?.dataset.step === id;
    if (value) ids.add(id); else ids.delete(id);
    setDone(steps.filter(step => ids.has(step.id)).map(step => step.id));
    setChosen(value ? undefined : id);
    if (fault?.id === id) setFault(null);
  }
  async function run(step: OnboardingChecklistStep) {
    if (busy) return;
    setFault(null);
    setBusy(step.id);
    try {
      await step.onAction?.();
      mark(step.id, true);
    } catch (reason) {
      setFault({ id: step.id, text: reason instanceof Error && reason.message ? reason.message : "That didn't work. Try again." });
    } finally {
      setBusy(null);
    }
  }

  const check = (step: OnboardingChecklistStep) => {
    const on = isDone(step.id);
    return (
      <button type="button" role="checkbox" aria-checked={on} aria-label={step.title} className={css.check}
        disabled={busy === step.id} onClick={() => mark(step.id, !on)}>
        <span className={css.box}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <motion.path d="M5.6 10.3 8.7 13.3 14.5 7" initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
              transition={calm ? { duration: 0 } : { pathLength: { duration: .24, ease: [.22, 1, .36, 1] }, opacity: { duration: .06 } }} />
          </svg>
        </span>
      </button>
    );
  };

  const round = 2 * Math.PI * 15;
  return (
    <section ref={root} className={cx(css.card, className)} aria-labelledby={uid + "title"}>
      <header className={css.header}>
        <span className={css.ring} role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={steps.length}
          aria-valuenow={count} aria-valuetext={`${count} of ${steps.length} steps done`} data-finished={finished || undefined}>
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle className={css.track} cx="18" cy="18" r="15" />
            <motion.circle className={css.arc} cx="18" cy="18" r="15" strokeDasharray={round} initial={false}
              animate={{ strokeDashoffset: round * (1 - (steps.length ? count / steps.length : 0)), opacity: count ? 1 : 0 }}
              transition={calm ? { duration: 0 } : springs.settle} />
          </svg>
          <AnimatePresence>
            {finished && (
              <motion.span className={css.tick} initial={{ opacity: 0, scale: calm ? 1 : .6 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }} transition={calm ? { duration: 0 } : { ...springs.snap, delay: .2 }}>
                <HugeiconsIcon icon={Tick02Icon} size={17} strokeWidth={2} aria-hidden />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <div className={css.heading}>
          <h3 className={css.title} id={uid + "title"}>{finished ? doneTitle : title}</h3>
          <p className={css.count}>{count} of {steps.length} done</p>
        </div>
        <Button variant="ghost" size="sm" aria-expanded={!hidden} aria-controls={uid + "body"}
          aria-label={hidden ? "Show steps" : "Hide steps"} onClick={() => setHidden(!hidden)}>
          <span className={css.hideText}>{hidden ? "Show" : "Hide"}</span>
          <span className={css.chevron} data-up={!hidden || undefined}><HugeiconsIcon icon={ArrowDown01Icon} {...glyph} size={15} /></span>
        </Button>
      </header>

      <Fold open={!hidden} id={uid + "body"}>
        <div className={css.body}>
          <ul className={css.list} onKeyDown={event => { if ((event.target as HTMLElement).matches("[data-step-title]")) roving(event); }}>
            <AnimatePresence initial={false}>
              {waiting.map(step => {
                const on = isDone(step.id);
                const open = openId === step.id && !on;
                const detail = !!(step.description || step.actionLabel);
                const id = `${uid}${step.id}`;
                return (
                  <motion.li key={step.id} className={css.fold} data-step={step.id} data-waiting="" data-done={on || undefined}
                    initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                    transition={calm ? { duration: 0 } : { ...springs.move, opacity: { duration: .16 } }}>
                    <div className={css.step} data-open={open || undefined}>
                      {check(step)}
                      <div className={css.main}>
                        {detail ? (
                          <button type="button" data-step-title="" id={id} className={css.name} aria-expanded={open} aria-controls={id + "panel"}
                            disabled={on} onClick={() => setChosen(open ? null : step.id)}><span>{step.title}</span></button>
                        ) : <div className={css.name}><span>{step.title}</span></div>}
                        {detail && (
                          <Fold open={open} id={id + "panel"} role="region" aria-labelledby={id}>
                            <div className={css.panel}>
                              {step.description && <div className={css.description}>{step.description}</div>}
                              {fault?.id === step.id && <p className={css.fault} role="alert"><HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={14} /><span>{fault.text}</span></p>}
                              {step.actionLabel && (
                                <Button size="sm" className={css.action} loading={busy === step.id} disabled={!!busy && busy !== step.id}
                                  onClick={() => run(step)}>{fault?.id === step.id ? "Try again" : step.actionLabel}</Button>
                              )}
                            </div>
                          </Fold>
                        )}
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          {group.length > 0 && (
            <div className={css.group}>
              <button type="button" className={css.toggle} data-group-toggle="" aria-expanded={groupOpen} aria-controls={uid + "group"}
                onClick={() => setGroupOpen(!groupOpen)}>
                <span>{group.length} completed</span>
                <span className={css.chevron} data-up={groupOpen || undefined}><HugeiconsIcon icon={ArrowDown01Icon} {...glyph} /></span>
              </button>
              <Fold open={groupOpen} id={uid + "group"}>
                <ul className={css.list}>
                  {group.map(step => (
                    <li key={step.id} data-step={step.id} data-done="">
                      <div className={css.step}>{check(step)}<div className={css.main}><div className={css.name}><span>{step.title}</span></div></div></div>
                    </li>
                  ))}
                </ul>
              </Fold>
            </div>
          )}
        </div>
      </Fold>
      <VisuallyHidden role="status">{finished ? doneTitle : `${count} of ${steps.length} steps done`}</VisuallyHidden>
    </section>
  );
}

export default OnboardingChecklist;
