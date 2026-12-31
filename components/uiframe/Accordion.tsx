/* UIFrame. MIT licence. */
"use client";

import { useId, type ReactNode } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, useRoving, useReducedMotion } from "./core";
import css from "./Accordion.module.css";

export type AccordionItem = {
  value: string;
  title: ReactNode;
  content: ReactNode;
  /** Quiet text at the end of the row, such as a count or status. */
  note?: ReactNode;
  disabled?: boolean;
};

export type AccordionProps = {
  items: readonly AccordionItem[];
  /** Values of the open sections. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (value: readonly string[]) => void;
  /** Lets several sections stay open. By default opening one closes the other. */
  multiple?: boolean;
  /** "lg" suits a page of questions, "md" a panel. */
  size?: "md" | "lg";
  /** Level of the headings that wrap the row buttons. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  className?: string;
};

const none: readonly string[] = [];

/** Stacked sections that open in place. */
export function Accordion({
  items, value, defaultValue = none, onChange, multiple = false, size = "md", headingLevel = 3, className
}: AccordionProps) {
  const [open, setOpen] = useControllable<readonly string[]>(value, defaultValue, onChange);
  const id = useId();
  const calm = useReducedMotion();
  const roving = useRoving({ selector: "[data-accordion-row]" });
  const Heading = `h${headingLevel}` as const;

  function toggle(item: string) {
    if (open.includes(item)) setOpen(open.filter(other => other !== item));
    else setOpen(multiple ? [...open, item] : [item]);
  }

  return (
    <div className={cx(css.root, css[size], className)}>
      {items.map((item, index) => {
        const shown = open.includes(item.value);
        const row = `${id}-row-${index}`, panel = `${id}-panel-${index}`;
        return (
          <div key={item.value} className={css.item}>
            {/* Arrow keys move between rows only from a row, so fields inside a panel keep them. */}
            <Heading className={css.heading} onKeyDown={event => {
              const root = event.currentTarget.parentElement?.parentElement;
              if (root) roving({ ...event, key: event.key, currentTarget: root, preventDefault: () => event.preventDefault() } as typeof event);
            }}>
              <button
                type="button" id={row} data-accordion-row="" className={css.row} disabled={item.disabled}
                aria-expanded={shown} aria-controls={panel} onClick={() => toggle(item.value)}
              >
                <span className={css.title}>{item.title}</span>
                {item.note && <span className={css.note}>{item.note}</span>}
                <motion.span className={css.icon} initial={false} animate={{ rotate: shown ? 180 : 0 }} transition={calm ? { duration: 0 } : springs.move}>
                  <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} />
                </motion.span>
              </button>
            </Heading>
            <motion.div
              id={panel} role="region" aria-labelledby={row} className={css.panel} inert={!shown}
              initial={false} animate={{ height: shown ? "auto" : 0, opacity: shown ? 1 : 0 }}
              transition={calm ? { duration: 0 } : { height: springs.move, opacity: { duration: shown ? .2 : .12 } }}
            >
              <motion.div className={css.content} initial={false} animate={{ y: shown || calm ? 0 : -6 }} transition={calm ? { duration: 0 } : springs.move}>{item.content}</motion.div>
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

export default Accordion;
