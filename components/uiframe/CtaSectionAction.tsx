/* UIFrame. MIT licence. */
"use client";

import { useState, type MouseEvent } from "react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "./Button";
import { cx, glyph } from "./core";
import face from "./Button.module.css";
import css from "./CtaSectionAction.module.css";

/** What a call to action does. With `href` it is a real link; without, a button. */
export type CtaSectionActionConfig = {
  label: string;
  href?: string;
  /** Opens the link in a new tab. */
  external?: boolean;
  /** On a button, a returned promise shows the loading state until it settles. On a link, call
   *  `event.preventDefault()` to hand navigation to a router. */
  onClick?: (event: MouseEvent<HTMLElement>) => unknown;
};

export type CtaSectionActionProps = {
  action: CtaSectionActionConfig;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
  arrow?: boolean;
  className?: string;
};

/** One action drawn as a kit button, whether it navigates or runs something. Shared by the section blocks. */
export function CtaSectionAction({ action, variant = "primary", size = "md", arrow = false, className }: CtaSectionActionProps) {
  const [busy, setBusy] = useState(false);
  const content = (
    <>
      {action.label}
      {arrow && <HugeiconsIcon icon={ArrowRight02Icon} {...glyph} className={css.arrow} />}
    </>
  );

  if (action.href !== undefined) {
    return (
      <a href={action.href} onClick={action.onClick}
        {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : null)}
        className={cx(face.button, face[variant], face[size], css.link, className)}>
        <span className={face.label}>{content}</span>
      </a>
    );
  }

  function press(event: MouseEvent<HTMLElement>) {
    const result = action.onClick?.(event);
    if (!(result instanceof Promise)) return;
    setBusy(true);
    // The host owns the error; the button only has to become usable again.
    const settle = () => setBusy(false);
    result.then(settle, settle);
  }
  return (
    <Button variant={variant} size={size} loading={busy} onClick={press} className={cx(css.action, className)}>{content}</Button>
  );
}

export default CtaSectionAction;
