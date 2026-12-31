/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { ActionSwapFace } from "./ActionSwapFace";
import { ButtonGroupHighlight, ButtonGroupResult, useButtonGroupHighlight, type ButtonGroupPress } from "./ButtonGroupHighlight";
import { Tooltip } from "./Tooltip";
import { VisuallyHidden, cx, useRoving, type Side } from "./core";
import css from "./FloatingButtonGroup.module.css";

export type FloatingButtonGroupAction = {
  type?: "action";
  id: string;
  /** Visible text and accessible name. With `iconOnly` it moves into a tooltip. */
  label: string;
  /** Every label this button can show, so its width never changes. */
  reserve?: readonly string[];
  icon?: ReactNode;
  iconOnly?: boolean;
  /** Marks an action that switches a mode on, such as Present. */
  pressed?: boolean;
  /** Shown in the tooltip only. The group does not bind the key. */
  shortcut?: string;
  disabled?: boolean;
  onSelect?: () => void;
};
export type FloatingButtonGroupItem = FloatingButtonGroupAction | { type: "separator"; id?: string };

export type FloatingButtonGroupProps = {
  /** Accessible name of the toolbar. */
  label: string;
  items: readonly FloatingButtonGroupItem[];
  /** "floating" lifts the tray over content such as a canvas. "muted" sits quietly on a page. */
  variant?: "muted" | "floating";
  size?: "sm" | "md";
  orientation?: "horizontal" | "vertical";
  /** Shows every item that has an icon as an icon only. An item's own `iconOnly` wins. */
  iconOnly?: boolean;
  tooltipSide?: Side;
  onAction?: (id: string) => void;
  className?: string;
};

/** Separate soft buttons in one tray, with a highlight that moves between them. For actions, not for a lasting choice. */
export function FloatingButtonGroup({
  label, items, variant = "muted", size = "md", orientation = "horizontal", iconOnly = false,
  tooltipSide = orientation === "vertical" ? "right" : "top", onAction, className
}: FloatingButtonGroupProps) {
  const tray = useRef<HTMLDivElement>(null);
  const base = useId();
  const vertical = orientation === "vertical";
  const actions = items.filter((item): item is FloatingButtonGroupAction => item.type !== "separator");
  const [stop, setStop] = useState<string | null>(null);
  const [press, setPress] = useState<ButtonGroupPress | null>(null);
  const rove = useRoving({ selector: "[data-mark]", orientation });
  const { active, pressed, mark, shown, handlers } = useButtonGroupHighlight(tray);
  const entry = actions.find(item => item.id === stop && !item.disabled) ?? actions.find(item => !item.disabled) ?? actions[0];
  const bare = (item: FloatingButtonGroupAction) => !!item.icon && (item.iconOnly ?? iconOnly);
  const recent = actions.find(item => item.id === press?.id);

  return (
    <>
      <div
        {...handlers} ref={tray} role="toolbar" aria-label={label} aria-orientation={orientation} onKeyDown={rove}
        className={cx(css.tray, css[variant], css[size], vertical && css.vertical, className)}
      >
        <ButtonGroupHighlight className={css.highlight} mark={mark} shown={shown} pressed={pressed} />
        {items.map((item, index) => {
          if (item.type === "separator") {
            return <span key={item.id ?? "rule" + index} role="separator" aria-orientation={vertical ? "horizontal" : "vertical"} className={css.rule} />;
          }
          const alone = bare(item);
          const button = (
            <button
              key={item.id} type="button" className={cx(css.button, alone && css.alone)} data-mark={item.id} data-lit={active === item.id || undefined}
              tabIndex={item.id === entry?.id ? 0 : -1} aria-label={alone ? item.label : undefined} aria-pressed={item.pressed}
              aria-disabled={item.disabled || undefined} aria-describedby={item.shortcut ? base + item.id : undefined}
              onFocus={() => setStop(item.id)}
              onClick={() => { if (item.disabled) return; setPress({ id: item.id, from: item.label }); item.onSelect?.(); onAction?.(item.id); }}
            >
              <span className={css.content}>
                {alone
                  ? <ActionSwapFace phase={item.label} label={null} icon={item.icon} className={css.lone} />
                  : <ActionSwapFace label={item.label} icon={item.icon} reserve={item.reserve} align={vertical ? "start" : "center"} />}
              </span>
            </button>
          );
          if (!alone && !item.shortcut) return button;
          return <Tooltip key={item.id} content={item.label} shortcut={item.shortcut} side={tooltipSide} delay={420}>{button}</Tooltip>;
        })}
      </div>
      {actions.map(item => item.shortcut && <VisuallyHidden key={item.id} id={base + item.id}>{`Shortcut ${item.shortcut}`}</VisuallyHidden>)}
      <ButtonGroupResult press={press} message={recent?.label ?? ""} />
    </>
  );
}

export default FloatingButtonGroup;
