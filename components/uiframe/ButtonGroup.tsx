/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type SyntheticEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { ActionSwapFace } from "./ActionSwapFace";
import { ButtonGroupHighlight, ButtonGroupResult, useButtonGroupHighlight, type ButtonGroupPress } from "./ButtonGroupHighlight";
import { DropdownMenuPanel, type DropdownMenuItem } from "./DropdownMenuPanel";
import { Tooltip } from "./Tooltip";
import { cx, glyph, useRoving, useIsoLayoutEffect } from "./core";
import css from "./ButtonGroup.module.css";

export type ButtonGroupItem = {
  id: string;
  /** Visible text and accessible name. */
  label: string;
  /** Every label this segment can show, so its width never changes. */
  reserve?: readonly string[];
  icon?: ReactNode;
  iconOnly?: boolean;
  /** A live value shown instead of the label, such as a zoom level. */
  content?: ReactNode;
  href?: string;
  disabled?: boolean;
  onSelect?: () => void;
};

export type ButtonGroupProps = {
  /** Accessible name of the group. */
  label: string;
  items: readonly ButtonGroupItem[];
  /** Adds a chevron segment with the less common actions. */
  menu?: { label: string; items: readonly DropdownMenuItem[] };
  variant?: "outline" | "solid";
  size?: "sm" | "md";
  orientation?: "horizontal" | "vertical";
  /** Segments with an icon drop their text when the row does not fit. */
  collapse?: boolean;
  disabled?: boolean;
  className?: string;
};

/** Keeps the tooltip shut on a segment whose text is already visible. */
const hold = (event: SyntheticEvent) => event.preventDefault();
/** The labels that decide a segment's width. A swap between reserved labels changes nothing. */
const room = ({ label, reserve }: ButtonGroupItem) => reserve?.includes(label) ? reserve.join("/") : label;

/** Related actions joined into one surface. */
export function ButtonGroup({
  label, items, menu, variant = "outline", size = "md", orientation = "horizontal", collapse = true, disabled, className
}: ButtonGroupProps) {
  const group = useRef<HTMLDivElement>(null);
  const chevron = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState<"first" | "last" | "panel">("first");
  const [press, setPress] = useState<ButtonGroupPress | null>(null);
  const vertical = orientation === "vertical";
  const compact = useCompact(group, collapse && !vertical, items.map(room).join());
  const rove = useRoving({ selector: "[data-mark]", orientation });
  const { active, pressed, mark, shown, handlers } = useButtonGroupHighlight(group);

  const order = [...items.map(item => item.id), ...(menu ? ["menu"] : [])];
  // The rules on both sides of the highlight step aside, so it reads as one soft shape.
  const quiet = (index: number) => (active !== null && (order[index] === active || order[index - 1] === active)) || undefined;
  const recent = items.find(item => item.id === press?.id);

  function onMenuKey(event: KeyboardEvent) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    event.stopPropagation();
    setFocus(event.key === "ArrowUp" ? "last" : "first");
    setOpen(true);
  }

  return (
    <>
      <div
        {...handlers} ref={group} role="group" aria-label={label} aria-disabled={disabled || undefined}
        className={cx(css.group, css[variant], css[size], vertical && css.vertical, className)}
        onKeyDown={rove}
      >
        <ButtonGroupHighlight className={css.highlight} mark={mark} shown={shown} pressed={pressed} />
        {items.map((item, index) => {
          const bare = !!item.icon && (item.iconOnly || compact);
          const off = disabled || item.disabled;
          const named = bare || item.content !== undefined;
          const shared = {
            className: cx(css.segment, bare && css.bare), "data-mark": item.id, "data-quiet": quiet(index),
            "aria-disabled": off || undefined, "aria-label": named ? item.label : undefined,
            onPointerEnter: named ? undefined : hold, onFocus: named ? undefined : hold
          };
          const inner = (
            <span className={css.content}>
              {item.content !== undefined ? <span className={css.value}>{item.content}</span>
                : bare ? <ActionSwapFace phase={item.label} label={null} icon={item.icon} className={css.lone} />
                : <ActionSwapFace label={item.label} icon={item.icon} reserve={item.reserve} align={vertical ? "start" : "center"} />}
            </span>
          );
          const segment = item.href && !off
            ? <a {...shared} href={item.href} onClick={item.onSelect}>{inner}</a>
            : (
              <button
                {...shared} type="button" disabled={disabled}
                onClick={() => { if (off) return; setPress({ id: item.id, from: item.label }); item.onSelect?.(); }}
              >
                {inner}
              </button>
            );
          // Always wrapped, so a segment that loses or regains its text stays the same element and keeps focus.
          return <Tooltip key={item.id} content={item.label} side={vertical ? "right" : "top"}>{segment}</Tooltip>;
        })}
        {menu && (
          <Tooltip content={menu.label} side={vertical ? "right" : "top"}>
            <button
              ref={chevron} type="button" className={cx(css.segment, css.bare, css.more)} data-mark="menu" data-quiet={quiet(items.length)}
              disabled={disabled} aria-label={menu.label}
              onPointerEnter={event => { if (open) event.preventDefault(); }}
              aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
              onKeyDown={onMenuKey}
              onClick={event => { setFocus(event.detail === 0 ? "first" : "panel"); setOpen(!open); }}
            >
              <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
            </button>
          </Tooltip>
        )}
      </div>
      <ButtonGroupResult press={press} message={recent?.label ?? ""} />
      {menu && (
        <DropdownMenuPanel
          id={id} open={open && !disabled} onClose={() => setOpen(false)} anchor={group} returnTo={chevron}
          items={menu.items} label={menu.label} focus={focus}
          placement={vertical ? { side: "right", align: "end" } : { side: "bottom", align: "end" }}
        />
      )}
    </>
  );
}

/** True once the row overflows its container, and false again when the container has grown by what was missing. */
function useCompact(group: { current: HTMLElement | null }, active: boolean, content: string) {
  const [compact, setCompact] = useState(false);
  const enough = useRef(0);
  useIsoLayoutEffect(() => { setCompact(false); }, [content, active]);
  useIsoLayoutEffect(() => {
    const node = group.current, parent = node?.parentElement;
    if (!active || !node || !parent) return;
    const check = () => {
      if (!compact && node.scrollWidth > node.clientWidth + 1) {
        enough.current = parent.clientWidth + node.scrollWidth - node.clientWidth;
        setCompact(true);
      } else if (compact && parent.clientWidth >= enough.current) setCompact(false);
    };
    check();
    const watch = new ResizeObserver(check);
    watch.observe(parent);
    watch.observe(node);
    return () => watch.disconnect();
  }, [group, active, compact, content]);
  return active && compact;
}

export default ButtonGroup;
