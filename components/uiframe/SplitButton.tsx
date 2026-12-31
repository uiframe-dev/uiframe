/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { ActionSwapFace, ActionSwapStatus } from "./ActionSwapFace";
import { Button } from "./Button";
import { DropdownMenuPanel, type DropdownMenuItem } from "./DropdownMenuPanel";
import { Tooltip } from "./Tooltip";
import { cx, glyph } from "./core";
import css from "./SplitButton.module.css";

export type SplitButtonProps = {
  /** The main action. A new label crossfades in while the width follows. */
  label: string;
  onClick?: () => void;
  /** The alternatives behind the chevron. */
  items: readonly DropdownMenuItem[];
  icon?: ReactNode;
  /** Names the chevron. Defaults to "<label>, more options". */
  menuLabel?: string;
  variant?: "primary" | "secondary";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

/** One default action with its close variants a chevron away. */
export function SplitButton({
  label, onClick, items, icon, menuLabel = `${label}, more options`, variant = "primary", size = "md", loading, disabled, className
}: SplitButtonProps) {
  const group = useRef<HTMLDivElement>(null);
  const chevron = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState<"first" | "last" | "panel">("first");
  return (
    <div className={cx(css.group, className)} data-variant={variant} data-waiting={loading || undefined}>
      <div ref={group} className={css.pair}>
        <Button className={css.main} variant={variant} size={size} loading={loading} disabled={disabled} onClick={onClick}>
          <ActionSwapFace label={label} icon={icon} />
        </Button>
        <Tooltip content={menuLabel}>
          <Button
            ref={chevron} className={css.more} variant={variant} size={size} disabled={disabled || loading}
            aria-label={menuLabel} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
            onPointerEnter={event => { if (open) event.preventDefault(); }}
            onClick={event => { setFocus(event.detail === 0 ? "first" : "panel"); setOpen(!open); }}
            onKeyDown={event => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              setFocus(event.key === "ArrowUp" ? "last" : "first");
              setOpen(true);
            }}
          >
            <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
          </Button>
        </Tooltip>
      </div>
      <ActionSwapStatus message={label} />
      <DropdownMenuPanel
        id={id} open={open && !disabled && !loading} onClose={() => setOpen(false)} anchor={group} returnTo={chevron}
        items={items} label={menuLabel} placement={{ side: "bottom", align: "end" }} focus={focus}
      />
    </div>
  );
}

export default SplitButton;
