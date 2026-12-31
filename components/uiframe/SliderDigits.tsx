/* UIFrame. MIT licence. */
"use client";

import { cx } from "./core";
import css from "./SliderDigits.module.css";

export type SliderDigitsProps = { text: string; className?: string };

/** A readout whose digits roll to their new value. Decorative: whatever shows it must also carry the value for assistive tech. */
export function SliderDigits({ text, className }: SliderDigitsProps) {
  const symbols = Array.from(text);
  return (
    <span className={cx(css.root, className)} aria-hidden="true">
      {symbols.map((symbol, index) => {
        // Counted from the right, so the ones column stays the ones column when a digit is added in front.
        const place = symbols.length - index;
        const digit = symbol >= "0" && symbol <= "9" ? Number(symbol) : -1;
        if (digit < 0) return <span key={`s${place}`} className={css.symbol}>{symbol}</span>;
        return (
          <span key={`d${place}`} className={css.window}>
            <span className={css.wheel} style={{ transform: `translateY(${digit * -10}%)` }}>
              {Array.from({ length: 10 }, (_, number) => <span key={number}>{number}</span>)}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default SliderDigits;
