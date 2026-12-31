/* UIFrame. MIT licence. */
"use client";

import type { CSSProperties } from "react";
import { cx, VisuallyHidden } from "./core";
import css from "./TextReveal.module.css";

export type TextRevealProps = {
  /** The copy to reveal. A \n starts a new line. */
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p";
  /** Seconds before the first word moves. */
  delay?: number;
  className?: string;
  id?: string;
};

const STEP = .045;
/** However long the copy is, the last word starts no later than this many seconds after the first. */
const SPREAD = .36;

/** Brings a headline in word by word when it mounts. The entrance is CSS alone, so it plays before any script has run
 *  and can never leave the copy hidden. Give the element a new `key` to play it again. */
export function TextReveal({ text, as: Tag = "h2", delay = 0, className, id }: TextRevealProps) {
  const lines = text.split("\n").map(line => line.split(/\s+/).filter(Boolean));
  const total = lines.flat().length;
  const step = total > 1 ? Math.min(STEP, SPREAD / (total - 1)) : 0;
  let order = 0;

  return (
    <Tag id={id} className={cx(css.reveal, className)}>
      <VisuallyHidden className={css.plain}>{lines.flat().join(" ")}</VisuallyHidden>
      <span aria-hidden="true">
        {lines.map((words, row) => (
          <span key={row} className={css.line}>
            {words.map((word, index) => {
              const start = (delay + order++ * step).toFixed(3) + "s";
              return [
                index > 0 && " ",
                <span key={index} className={css.slot}>
                  <span className={css.word} style={{ "--start": start } as CSSProperties}>{word}</span>
                </span>
              ];
            })}
          </span>
        ))}
      </span>
    </Tag>
  );
}

export default TextReveal;
