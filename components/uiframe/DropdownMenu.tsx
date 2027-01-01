/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { Button, type ButtonProps } from "./Button";
import { DropdownMenuPanel, type DropdownMenuItem } from "./DropdownMenuPanel";
import { Tooltip } from "./Tooltip";
import { cx, glyph, mergeRefs, useControllable, type Align, type Side } from "./core";
import css from "./DropdownMenu.module.css";

export type DropdownMenuProps = {
  /** Trigger text, and its accessible name when `iconOnly`. */
  label: string;
  items: readonly DropdownMenuItem[];
  /** Leading icon in the trigger. */
  icon?: ReactNode;
  /** Shows only the icon, as a square button. */
  iconOnly?: boolean;
  /** Names the menu when it should differ from the trigger, such as "Actions for Q3 forecast". */
  menuLabel?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  side?: Side;
  align?: Align;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

/** A button that opens a list of commands. */
export function DropdownMenu({
  label, items, icon, iconOnly = false, menuLabel = label, variant = "secondary", size = "md",
  side = "bottom", align = "start", disabled, open, defaultOpen = false, onOpenChange, className, ref
}: DropdownMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const [focus, setFocus] = useState<"first" | "last" | "panel">("first");

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    setFocus(event.key === "ArrowUp" ? "last" : "first");
    setShown(true);
  }

  const button = (
    <Button
      ref={mergeRefs(trigger, ref)}
      variant={variant} size={size} iconOnly={iconOnly} disabled={disabled}
      className={cx(css.trigger, variant === "primary" && css.filled, className)}
      aria-haspopup="menu" aria-expanded={shown} aria-controls={shown ? id : undefined}
      aria-label={iconOnly ? label : undefined}
      // The open menu says enough. Its name must not appear on top of it.
      onPointerEnter={event => { if (shown) event.preventDefault(); }}
      onKeyDown={onKeyDown}
      // Keyboard presses report no click count: they land on the first row, a pointer lands on the menu.
      onClick={event => { setFocus(event.detail === 0 ? "first" : "panel"); setShown(!shown); }}
    >
      {icon && <span className={css.icon} aria-hidden="true">{icon}</span>}
      {!iconOnly && <span className={css.text}>{label}</span>}
      {!iconOnly && <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />}
    </Button>
  );
  return (
    <>
      {iconOnly ? <Tooltip content={label}>{button}</Tooltip> : button}
      <DropdownMenuPanel
        id={id} open={shown && !disabled} onClose={() => setShown(false)} anchor={trigger} items={items} label={menuLabel}
        placement={{ side, align }} focus={focus}
      />
    </>
  );
}

export type {
  DropdownMenuItem, DropdownMenuAction, DropdownMenuCheck, DropdownMenuRadio, DropdownMenuSubmenu
} from "./DropdownMenuPanel";
export default DropdownMenu;
