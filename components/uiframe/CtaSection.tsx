/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Cancel01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Avatar } from "./Avatar";
import { AvatarGroup, type AvatarGroupMember } from "./AvatarGroup";
import { Button } from "./Button";
import { CtaSectionAction, type CtaSectionActionConfig } from "./CtaSectionAction";
import { cx, glyph, springs, useReducedMotion } from "./core";
import css from "./CtaSection.module.css";

export type CtaSectionVariant = "centered" | "split" | "banner";

/** The checklist card beside the copy in the split layout. Decorative: assistive tech skips it. */
export type CtaSectionChecklist = {
  title: string;
  steps: readonly string[];
  /** People who slide in beside the last step, such as the teammates it invites. */
  people?: readonly AvatarGroupMember[];
  /** Status text while the steps run and once they are finished. */
  workingLabel?: string;
  doneLabel?: string;
};

export type CtaSectionProps = {
  variant?: CtaSectionVariant;
  title?: ReactNode;
  description?: ReactNode;
  primaryAction?: CtaSectionActionConfig;
  secondaryAction?: CtaSectionActionConfig;
  /** One quiet line under the actions of the centered layout, e.g. what happens next. */
  note?: ReactNode;
  /** Faces beside the note, such as the teammates who are already in the workspace. */
  people?: readonly AvatarGroupMember[];
  /** Accessible name of the faces. */
  peopleLabel?: string;
  /** Short reasons listed in the split layout. */
  points?: readonly string[];
  checklist?: CtaSectionChecklist;
  /** Replaces the checklist card in the split layout. */
  media?: ReactNode;
  /** Gives the banner a dismiss button. Called after the banner has closed its gap. */
  onDismiss?: () => void;
  className?: string;
};

const sampleChecklist: CtaSectionChecklist = {
  title: "New workspace",
  steps: ["Create the workspace", "Import your records", "Invite your team"]
};

function Checklist({ title, steps, people = [], workingLabel = "Setting up", doneLabel = "Ready" }: CtaSectionChecklist) {
  const card = useRef<HTMLDivElement>(null);
  const seen = useInView(card, { once: true, amount: .5 });
  const reduced = useReducedMotion();
  const [count, setCount] = useState(0);
  const total = steps.length;
  const finished = reduced ? total : Math.min(count, total);

  useEffect(() => {
    if (!seen || reduced || count >= total) return;
    const timer = window.setTimeout(() => setCount(count + 1), count === 0 ? 500 : 750);
    return () => window.clearTimeout(timer);
  }, [seen, reduced, count, total]);

  return (
    <div ref={card} className={css.card} aria-hidden="true">
      <div className={css.cardHead}>
        <span>{title}</span>
        <span className={css.status} data-done={finished === total || undefined}>
          <AnimatePresence initial={false}>
            <motion.span key={finished === total ? "done" : "working"} initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -8 }} transition={{ duration: reduced ? 0 : .2, ease: [.22, 1, .36, 1] }}>
              {finished === total ? doneLabel : workingLabel}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>
      <div className={css.track}><span style={{ scale: `${total ? finished / total : 1} 1` }} /></div>
      <ol className={css.steps}>
        {steps.map((step, index) => (
          <li key={step} data-state={index < finished ? "done" : index === finished ? "active" : "waiting"}>
            <span className={css.mark}><HugeiconsIcon icon={Tick02Icon} {...glyph} size={14} strokeWidth={2} /></span>
            <span className={css.step}>{step}</span>
            {index === total - 1 && index <= finished && people.length > 0 && (
              <span className={css.faces}>
                {people.slice(0, 3).map((person, at) => (
                  <motion.span key={person.id ?? person.name} initial={reduced ? false : { opacity: 0, x: 14, scale: .8 }} animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ ...springs.move, delay: at * .07 }}><Avatar name={person.name} src={person.src} tone={person.tone} size="sm" decorative /></motion.span>
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A closing invitation with one main action: centred, beside a visual, or as a single-line banner. */
export function CtaSection({
  variant = "centered",
  title = "Ready to get started?",
  description = "Set up a workspace now and bring your team in when it suits you.",
  primaryAction = { label: "Get started", href: "#" },
  secondaryAction, note, people = [], peopleLabel = "Team members", points = [], checklist = sampleChecklist, media, onDismiss, className
}: CtaSectionProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(true);

  if (variant === "banner") {
    return (
      <AnimatePresence initial={false} onExitComplete={onDismiss}>
        {open && (
          <motion.section key="banner" className={cx(css.root, css.clip, className)} aria-labelledby={id}
            exit={{ height: 0, opacity: 0 }} transition={reduced ? { duration: 0 } : springs.settle}>
            <div className={css.banner}>
              <p className={css.line}>
                <strong id={id}>{title}</strong>
                {description && <span>{description}</span>}
              </p>
              <div className={css.bannerActions}>
                {secondaryAction && <CtaSectionAction action={secondaryAction} variant="ghost" size="sm" />}
                <CtaSectionAction action={primaryAction} size="sm" arrow />
                {onDismiss && (
                  <Button variant="ghost" size="sm" iconOnly aria-label="Dismiss" onClick={() => setOpen(false)}>
                    <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
                  </Button>
                )}
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    );
  }

  const copy = (
    <>
      <h2 id={id} className={css.title}>{title}</h2>
      {description && <p className={css.description}>{description}</p>}
      {variant === "split" && points.length > 0 && (
        <ul className={css.points}>
          {points.map(point => <li key={point}><HugeiconsIcon icon={Tick02Icon} {...glyph} /><span>{point}</span></li>)}
        </ul>
      )}
      <div className={css.actions}>
        <CtaSectionAction action={primaryAction} size="lg" arrow />
        {secondaryAction && <CtaSectionAction action={secondaryAction} variant="secondary" size="lg" />}
      </div>
      {people.length > 0
        ? <div className={css.company}><AvatarGroup members={people} size="sm" label={peopleLabel} />{note && <p className={css.note}>{note}</p>}</div>
        : note && <p className={css.note}>{note}</p>}
    </>
  );

  return (
    <section className={cx(css.root, className)} aria-labelledby={id}>
      {variant === "split"
        ? <div className={css.split}>
            <div className={css.copy}>{copy}</div>
            <div className={css.stage}>{media ?? <Checklist {...checklist} />}</div>
          </div>
        : <div className={css.centered}>{copy}</div>}
    </section>
  );
}

export default CtaSection;
