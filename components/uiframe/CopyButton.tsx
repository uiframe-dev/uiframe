/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { ActionSwapFace } from "./ActionSwapFace";
import { Button } from "./Button";
import { IconMorph } from "./IconMorph";
import { Tooltip } from "./Tooltip";
import { VisuallyHidden, cx, glyph } from "./core";
import css from "./CopyButton.module.css";

export type CopyButtonProps = {
  /** The text to copy. */
  value: string;
  label?: string;
  copiedLabel?: string;
  failedLabel?: string;
  iconOnly?: boolean;
  /** Drops the word when the nearest size container is 420px wide or less. */
  fold?: boolean;
  variant?: "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  onCopied?: () => void;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** Copies a value and confirms it on the spot, without changing width: it keeps room for the longer of the two words, and icon and word stand centred in it. Only a failure may widen it. */
export function CopyButton({
  value, label = "Copy", copiedLabel = "Copied", failedLabel = "Not copied", iconOnly = false, fold = false,
  variant = "secondary", size = "md", disabled, onCopied, className, ref
}: CopyButtonProps) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const [count, setCount] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    let outcome: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(value);
      onCopied?.();
    } catch { outcome = "failed"; }
    setResult(outcome);
    setCount(last => last + 1);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setResult(null), outcome === "copied" ? 1800 : 3000);
  }

  const sign = (
    <span className={css.glyph} data-result={result ?? undefined} aria-hidden="true">
      {result === "failed" ? <HugeiconsIcon icon={AlertCircleIcon} {...glyph} /> : <IconMorph name="copy" active={result === "copied"} />}
    </span>
  );
  const button = (
    <Button
      ref={ref} variant={variant} size={size} iconOnly={iconOnly} disabled={disabled} onClick={copy}
      className={cx(css.button, fold && css.fold, className)} aria-label={label}
    >
      {iconOnly ? sign : (
        <span className={css.face}>
          {[label, copiedLabel].map(word => <span key={word} className={css.room} aria-hidden="true">{word}</span>)}
          <span className={css.shown}>
            {sign}
            <ActionSwapFace align="start" label={result === "copied" ? copiedLabel : result === "failed" ? failedLabel : label} />
          </span>
        </span>
      )}
    </Button>
  );
  return (
    <>
      {iconOnly ? <Tooltip content={result === "copied" ? copiedLabel : result === "failed" ? failedLabel : label}>{button}</Tooltip> : button}
      {/* The key makes a second copy of the same value announce again. */}
      <VisuallyHidden role="status"><span key={count}>{result && `${label}: ${result === "copied" ? copiedLabel : failedLabel}`}</span></VisuallyHidden>
    </>
  );
}

export default CopyButton;
