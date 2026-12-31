/* UIFrame. MIT licence. */
"use client";

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, VisuallyHidden, useReducedMotion } from "./core";
import { useFieldControl } from "./Field";
import css from "./DatePickerTrigger.module.css";

export type DatePickerTriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value" | "children"> & {
  icon: ReactNode;
  /** The formatted value. Empty shows the placeholder. */
  text: string;
  placeholder: string;
  open: boolean;
  /** What opens: a dialog (calendar) or a listbox (times). */
  popup: "dialog" | "listbox";
  invalid?: boolean;
  required?: boolean;
  /** 1 when the value moved later, -1 when it moved earlier. Changed words roll that way. */
  trend?: 1 | -1;
  ref?: Ref<HTMLButtonElement>;
};

/** The closed face of the date and time pickers. It is a combobox: the field label names it, its text is the value. */
export function DatePickerTrigger({
  icon, text, placeholder, open, popup, invalid, required, trend = 1, className, id, disabled, "aria-describedby": describedBy, ref, ...rest
}: DatePickerTriggerProps) {
  const reduced = useReducedMotion();
  const wired = useFieldControl({ id, invalid, describedBy, disabled });
  return (
    <button {...rest} {...wired} ref={ref} type="button" role="combobox" aria-haspopup={popup} aria-expanded={open}
      aria-required={required || wired["aria-required"]}
      className={cx(css.trigger, className)} data-empty={!text || undefined}>
      <span className={css.icon}>{icon}</span>
      <VisuallyHidden>{text || placeholder}</VisuallyHidden>
      <span className={css.text} aria-hidden="true">
        {(text || placeholder).split(" ").map((word, index) => (
          <span key={index} className={css.word}>
            <AnimatePresence initial={false} mode="popLayout" custom={trend}>
              <motion.span key={word} custom={trend}
                variants={{
                  enter: (way: number) => ({ y: reduced ? 0 : `${way * 70}%`, opacity: 0 }),
                  rest: { y: "0%", opacity: 1 },
                  leave: (way: number) => ({ y: reduced ? 0 : `${way * -70}%`, opacity: 0 })
                }}
                initial="enter" animate="rest" exit="leave"
                transition={{ duration: reduced ? 0 : .2, ease: [.22, 1, .36, 1] }}>
                {word}
              </motion.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
      <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
    </button>
  );
}

export default DatePickerTrigger;
