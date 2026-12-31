/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { DropdownMenuPanel, type DropdownMenuItem } from "./DropdownMenuPanel";
import { VisuallyHidden, cx } from "./core";
import css from "./ContextMenu.module.css";

export type ContextMenuProps = {
  /** Names the target and its menu, such as "Actions for Q3 forecast". */
  label: string;
  items: readonly DropdownMenuItem[];
  children: ReactNode;
  /** Also opens on a plain press. Only for targets with no press action of their own. */
  openOnPress?: boolean;
  /** Set to false when the content already has a focusable element; the keys work from there. */
  focusable?: boolean;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
};

type Spot = { left: number; top: number; width: number; height: number };

/** Opens a menu where the pointer is: right-click, long press, or Shift+F10 from the keyboard. */
export function ContextMenu({
  label, items, children, openOnPress = false, focusable = true, disabled, onOpenChange, className
}: ContextMenuProps) {
  const hint = useId();
  const target = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement>(null);
  const point = useRef<HTMLSpanElement>(null);
  const [spot, setSpot] = useState<Spot>({ left: 0, top: 0, width: 0, height: 0 });
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [focus, setFocus] = useState<"first" | "panel">("panel");
  const press = useRef({ timer: 0, x: 0, y: 0, fired: false });
  const byKey = useRef(0);
  const byKeyboard = focus === "first";

  const change = (next: boolean) => { setOpen(next); onOpenChange?.(next); };
  function show(next: Spot, from: "first" | "panel") {
    const active = document.activeElement as HTMLElement | null;
    back.current = active && target.current?.contains(active) ? active : target.current;
    setSpot(next);
    setFocus(from);
    setCount(last => last + 1);
    change(true);
  }
  const showAt = (left: number, top: number) => show({ left, top, width: 0, height: 0 }, "panel");
  function showUnder(from: "first" | "panel") {
    const node = document.activeElement !== target.current && target.current?.contains(document.activeElement) ? document.activeElement : target.current;
    const box = node!.getBoundingClientRect();
    show({ left: box.left, top: box.top, width: box.width, height: box.height }, from);
  }

  // The menu belongs to a point on the page, so it leaves when the page moves under it.
  const latest = useRef(change);
  latest.current = change;
  useEffect(() => {
    if (!open) return;
    const leave = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[role='menu']")) return;
      latest.current(false);
    };
    window.addEventListener("scroll", leave, true);
    window.addEventListener("resize", leave);
    return () => { window.removeEventListener("scroll", leave, true); window.removeEventListener("resize", leave); };
  }, [open]);
  useEffect(() => () => clearTimeout(press.current.timer), []);

  function onContextMenu(event: MouseEvent) {
    if (disabled) return;
    event.preventDefault();
    event.stopPropagation();
    // The menu key can report itself twice, once as a key and once as this event.
    if (Date.now() - byKey.current < 200 || press.current.fired) return;
    clearTimeout(press.current.timer);
    press.current.fired = "pointerType" in event.nativeEvent && event.nativeEvent.pointerType === "touch";
    showAt(event.clientX, event.clientY);
  }
  function onKeyDown(event: KeyboardEvent) {
    const asks = event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
    const enters = event.target === target.current && openOnPress && (event.key === "Enter" || event.key === " ");
    if (disabled || !(asks || enters)) return;
    event.preventDefault();
    byKey.current = Date.now();
    showUnder("first");
  }
  // iOS has no contextmenu event for a long press, so the hold is timed here.
  function onPointerDown(event: PointerEvent) {
    press.current.fired = false;
    if (disabled || event.pointerType === "mouse") return;
    const { clientX: x, clientY: y } = event;
    clearTimeout(press.current.timer);
    press.current = { x, y, fired: false, timer: window.setTimeout(() => { press.current.fired = true; navigator.vibrate?.(8); showAt(x, y); }, 480) };
  }
  function onPointerMove(event: PointerEvent) {
    if (Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > 10) clearTimeout(press.current.timer);
  }
  const cancel = () => clearTimeout(press.current.timer);

  return (
    <>
      <div
        ref={target} role="group" aria-label={label} aria-describedby={disabled ? undefined : hint} tabIndex={focusable && !disabled ? 0 : undefined}
        className={cx(css.target, className)} data-open={open || undefined}
        onContextMenu={onContextMenu} onKeyDown={onKeyDown}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={cancel} onPointerCancel={cancel}
        // The release that ends a long press must not also press what is under the finger.
        onClickCapture={event => { if (press.current.fired) { event.preventDefault(); event.stopPropagation(); press.current.fired = false; } }}
        onClick={event => {
          if (!openOnPress || disabled || open) return;
          if (event.detail === 0) showUnder("first"); else showAt(event.clientX, event.clientY);
        }}
      >
        {children}
      </div>
      <VisuallyHidden id={hint}>Right-click, long press or press Shift F10 for actions.</VisuallyHidden>
      <span ref={point} className={css.point} style={spot} aria-hidden="true" />
      <DropdownMenuPanel
        open={open && !disabled} instance={count} onClose={() => change(false)} anchor={point} returnTo={back}
        items={items} label={label} placement={{ side: "bottom", align: "start", gap: byKeyboard ? 6 : 0 }} focus={focus} grow={byKeyboard ? "edge" : "point"}
      />
    </>
  );
}

export type { DropdownMenuItem as ContextMenuItem } from "./DropdownMenuPanel";
export default ContextMenu;
