/* UIFrame. MIT licence. */
"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion, useDragControls, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Portal, cx, glyph, springs, useAnchored, useDismiss, useFocusTrap, useMediaQuery, useRoving, useScrollLock, type Placement, useReducedMotion, useIsoLayoutEffect } from "./core";
import { useSteadyClicks } from "./steadyClicks";
import css from "./DropdownMenuPanel.module.css";

type RowBase = { id?: string; label: string; icon?: ReactNode; disabled?: boolean };

export type DropdownMenuAction = RowBase & {
  type?: "action";
  /** A quiet second line under the label. */
  description?: string;
  /** Shown at the end of the row, such as "⌘D". The menu does not bind the key. */
  shortcut?: string;
  /** Renders a link instead of a button. */
  href?: string;
  destructive?: boolean;
  /** Shows a spinner in place of the icon and ignores presses. */
  busy?: boolean;
  /** Leaves the menu open after the press. */
  keepOpen?: boolean;
  onSelect?: () => void;
};
export type DropdownMenuCheck = RowBase & {
  type: "checkbox"; checked: boolean; onChange: (checked: boolean) => void; shortcut?: string;
  /** Checkboxes keep the menu open unless this is false. */
  keepOpen?: boolean;
};
export type DropdownMenuRadio = {
  type: "radio"; id?: string;
  /** Heading above the options, and the name of the group. */
  label: string;
  value: string; onChange: (value: string) => void; keepOpen?: boolean;
  options: readonly { value: string; label: string; icon?: ReactNode; disabled?: boolean }[];
};
export type DropdownMenuSubmenu = RowBase & { type: "submenu"; items: readonly DropdownMenuItem[] };
export type DropdownMenuItem =
  | DropdownMenuAction | DropdownMenuCheck | DropdownMenuRadio | DropdownMenuSubmenu
  | { type: "separator"; id?: string }
  | { type: "label"; id?: string; label: string }
  /** Anything else inside the menu. Give a focusable row `data-menu-row` to join arrow-key movement and the
   *  highlight, and a line that holds several controls `data-menu-surface` so the highlight covers all of it. */
  | { type: "custom"; id: string; content: ReactNode };

export type DropdownMenuCloseReason = "select" | "escape" | "outside" | "tab" | "back";

export type DropdownMenuPanelProps = {
  open: boolean;
  onClose: (reason: DropdownMenuCloseReason) => void;
  /** The element the menu is placed against. */
  anchor: RefObject<HTMLElement | null>;
  /** Gets focus back when the menu closes. Defaults to the anchor. */
  returnTo?: RefObject<HTMLElement | null>;
  items: readonly DropdownMenuItem[];
  /** Accessible name of the menu. */
  label: string;
  id?: string;
  placement?: Placement;
  /** Where focus lands on open: a row for the keyboard, the menu itself for the pointer. */
  focus?: "first" | "last" | "panel" | "none";
  /** "sheet" rises from the bottom edge over a scrim, for phones. */
  presentation?: "popover" | "sheet";
  /** "point" grows the menu out of the exact spot its anchor marks, for menus that open under the pointer. */
  grow?: "edge" | "point";
  /** Change it to open a fresh menu while the previous one is still fading, as a context menu does. */
  instance?: string | number;
  className?: string;
  /** Set by a parent menu: its own elements, so a press there does not count as outside. */
  within?: RefObject<HTMLElement | null>[];
  onPointerInside?: () => void;
};

const rows = "[data-menu-row]", surface = "[data-menu-surface]";
const parts = "[data-menu-row], [data-menu-part]";
const still = { duration: 0 };

/** The menu surface behind DropdownMenu, ContextMenu, SplitButton, ButtonGroup and UserMenu. */
export function DropdownMenuPanel({ open, instance = 0, ...rest }: DropdownMenuPanelProps) {
  return (
    <Portal>
      <AnimatePresence>{open && <Layer key={instance} {...rest} />}</AnimatePresence>
    </Portal>
  );
}

function Layer({
  onClose, anchor, returnTo = anchor, items, label, id, placement, focus = "first", presentation = "popover",
  grow = "edge", className, within, onPointerInside
}: Omit<DropdownMenuPanelProps, "open" | "instance">) {
  const present = useIsPresent();
  const calm = useReducedMotion();
  const sheet = presentation === "sheet";
  const layer = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // The menu leaves on the first half of a double click, and the page below it would take the second.
  useSteadyClicks(layer);
  const place = useAnchored(anchor, layer, present && !sheet, placement);
  const placed = sheet || place.style.visibility !== "hidden";
  const drag = useDragControls();
  const [submenu, setSubmenu] = useState<{ key: string; focus: "first" | "none" } | null>(null);
  const [keys, setKeys] = useState(focus === "first" || focus === "last");
  const [mark, setMark] = useState({ top: 0, height: 0, shown: false, glide: false, tone: "" });
  const pointer = useRef(false);
  const timer = useRef(0);
  const grace = useRef(0);
  const family = useMemo(() => [...(within ?? []), layer], [within]);
  const rove = useRoving({ selector: rows, typeahead: true });

  const giveBack = useCallback(() => returnTo.current?.focus({ preventScroll: true }), [returnTo]);
  const close = useCallback((reason: DropdownMenuCloseReason) => {
    if (reason !== "outside") giveBack();
    // An outside press may move focus by itself. Only step in when it would otherwise be lost.
    else setTimeout(() => {
      const now = document.activeElement;
      if (!now || now === document.body || panel.current?.contains(now)) giveBack();
    });
    onClose(reason);
  }, [giveBack, onClose]);

  useDismiss(present, close, within ? family : [layer, anchor, returnTo]);
  useScrollLock(sheet && present);
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(grace.current); }, []);

  // The rows arrive a beat after the surface, one behind the other. Later changes to the list do not play again.
  useIsoLayoutEffect(() => {
    const root = panel.current;
    if (!placed || !root?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    Array.from(root.querySelectorAll<HTMLElement>(parts))
      .filter(node => !node.parentElement?.closest("[data-menu-part]"))
      .forEach((node, index) => node.animate([{ opacity: 0 }, {}], {
        duration: 180, delay: 30 + Math.min(index, 9) * 16, easing: "ease-out", fill: "backwards"
      }));
  }, [placed]);

  // Focus waits for the first placement, because an element that is still hidden cannot take it.
  useEffect(() => {
    if (!placed || focus === "none") return;
    const list = Array.from(panel.current?.querySelectorAll<HTMLElement>(`${rows}:not([aria-disabled="true"])`) ?? []);
    const target = focus === "first" ? list[0] : focus === "last" ? list[list.length - 1] : null;
    (target ?? panel.current)?.focus({ preventScroll: true });
  }, [placed, focus]);
  useFocusTrap(panel, sheet && present, { restore: false });

  // Closed by its owner rather than from inside: focus must still not be lost with the menu.
  useEffect(() => {
    if (!present && panel.current?.contains(document.activeElement)) giveBack();
  }, [present, giveBack]);

  const rowOf = (target: EventTarget) => {
    if (!(target instanceof Element)) return null;
    // A custom line can hold several controls. Pointing at the line means its current one.
    const row = target.closest<HTMLElement>(rows) ?? target.closest(surface)?.querySelector<HTMLElement>(rows);
    return row && panel.current?.contains(row) ? row : null;
  };

  function onFocus(event: FocusEvent) {
    if (!panel.current?.contains(event.target)) return;
    const row = rowOf(event.target);
    if (!row) { setMark(last => ({ ...last, shown: false })); return; }
    const box = row.closest<HTMLElement>(surface) ?? row;
    let top = 0;
    for (let node: HTMLElement | null = box; node && node !== panel.current; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
    setMark(last => ({
      top, height: box.offsetHeight, shown: true, tone: row.dataset.tone ?? "",
      glide: last.shown && pointer.current
    }));
    pointer.current = false;
  }

  const hover = (row: HTMLElement | null) => {
    pointer.current = true;
    if (!row) panel.current?.focus({ preventScroll: true });
    else if (row !== document.activeElement) row.focus({ preventScroll: true });
    pointer.current = false;
  };

  function onPointerMove(event: PointerEvent) {
    if (event.pointerType === "touch" || !panel.current?.contains(event.target as Node)) return;
    if (keys) setKeys(false);
    onPointerInside?.();
    const found = rowOf(event.target);
    clearTimeout(grace.current);
    const row = found?.getAttribute("aria-disabled") === "true" ? null : found;
    const opens = row?.dataset.submenu;
    if (submenu) {
      // Crossing other rows on the way to an open submenu must not close it, so a change waits a moment.
      clearTimeout(timer.current);
      if (opens === submenu.key || !row) return;
      timer.current = window.setTimeout(() => {
        setSubmenu(opens ? { key: opens, focus: "none" } : null);
        hover(row);
      }, 160);
      return;
    }
    if (row === document.activeElement || (!row && document.activeElement === panel.current)) return;
    clearTimeout(timer.current);
    // A separator between two rows is crossed in a moment, so the highlight waits there and then glides on.
    if (!row) { grace.current = window.setTimeout(() => hover(null), 80); return; }
    hover(row);
    if (opens) timer.current = window.setTimeout(() => setSubmenu({ key: opens, focus: "none" }), 120);
  }

  function onPointerLeave(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    clearTimeout(timer.current);
    clearTimeout(grace.current);
    if (!submenu && panel.current?.contains(document.activeElement)) hover(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Submenus are portalled, but React still bubbles their keys here.
    if (!panel.current?.contains(event.target as Node)) return;
    // Rows and shortcuts around the trigger must not react to keys meant for the menu.
    if (event.key !== "Escape" && event.key !== "Tab") event.stopPropagation();
    if (event.defaultPrevented) return;
    if (!keys) setKeys(true);
    pointer.current = false;
    clearTimeout(grace.current);
    if (event.key === "Tab" && !sheet) { close("tab"); return; }
    const row = rowOf(event.target);
    if (event.key === "ArrowRight" && row?.dataset.submenu) {
      event.preventDefault();
      setSubmenu({ key: row.dataset.submenu, focus: "first" });
      return;
    }
    if (event.key === "ArrowLeft" && within) { event.preventDefault(); close("back"); return; }
    if (event.key === " " && row?.tagName === "A") { event.preventDefault(); row.click(); return; }
    rove(event);
  }

  function choose(event: MouseEvent, disabled: boolean | undefined, run: (() => void) | undefined, keepOpen?: boolean) {
    if (disabled) { event.preventDefault(); return; }
    // Focus is home before the action runs, so an action that opens a dialog keeps the focus it takes.
    if (!keepOpen) close("select");
    run?.();
  }

  const content = render(items, {
    choose, submenu, present, family,
    openSubmenu: (key, byKeyboard) => {
      clearTimeout(timer.current);
      setSubmenu(now => now?.key === key && now.focus === "first" ? now : { key, focus: byKeyboard ? "first" : "none" });
    },
    closeSubmenu: reason => {
      setSubmenu(null);
      if (reason === "select" || reason === "outside" || reason === "tab") close(reason);
    },
    keepSubmenu: () => clearTimeout(timer.current)
  });

  const from = place.side === "top" ? { y: 5 } : place.side === "left" ? { x: 5 } : place.side === "right" ? { x: -5 } : { y: -5 };
  const spot = grow === "point" && placed ? anchor.current?.getBoundingClientRect() : undefined;
  const origin = useRef<string>(undefined);
  // Read once: the menu may sit away from its point near an edge of the window, and still grows out of it.
  if (spot && !origin.current) {
    origin.current = `${spot.left + spot.width / 2 - Number(place.style.left)}px ${spot.top + spot.height / 2 - Number(place.style.top)}px`;
  }
  const resting = { opacity: 1, scale: 1, x: 0, y: 0 };
  const motionProps = sheet
    ? {
        initial: calm ? { opacity: 0 } : { y: "100%" }, animate: calm ? { opacity: 1 } : { y: 0 },
        exit: calm ? { opacity: 0 } : { y: "100%", transition: { duration: .2, ease: [.7, 0, .84, 0] as const } },
        transition: calm ? { duration: .1 } : springs.move
      }
    : {
        initial: calm ? { opacity: 0 } : grow === "point" ? { opacity: 0, scale: .92 } : { opacity: 0, scale: .97, ...from },
        animate: placed ? resting : undefined,
        exit: calm ? { opacity: 0 } : { opacity: 0, scale: .985 },
        transition: grow === "point" && present && !calm
          ? { ...springs.snap, opacity: { duration: .12 } }
          : { duration: present ? .16 : .09, ease: [.16, 1, .3, 1] as const }
      };

  return (
    <>
      {sheet && (
        <motion.div
          className={css.scrim} aria-hidden="true"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: calm ? .1 : .2 }}
        />
      )}
      <div
        ref={layer}
        className={cx(css.layer, sheet && css.bottom)}
        style={sheet ? undefined : place.style}
        // Presses inside must not reach a clickable row or card the trigger sits in.
        onClick={event => event.stopPropagation()}
        onContextMenu={event => { event.preventDefault(); event.stopPropagation(); }}
        onPointerEnter={onPointerInside}
      >
        <motion.div
          {...motionProps}
          ref={panel}
          id={id}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          className={cx(css.panel, sheet && css.sheet, className)}
          data-keys={keys || undefined}
          data-leaving={!present || undefined}
          style={sheet ? undefined : { transformOrigin: origin.current ?? place.style.transformOrigin }}
          onFocus={onFocus}
          onKeyDown={onKeyDown}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
          drag={sheet && !calm ? "y" : false}
          dragListener={false}
          dragControls={drag}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: .9 }}
          onDragEnd={(_, info) => { if (info.offset.y > 80 || info.velocity.y > 500) close("escape"); }}
        >
          {sheet && <span className={css.grip} aria-hidden="true" onPointerDown={event => drag.start(event)} />}
          <motion.span
            className={css.highlight} aria-hidden="true" data-tone={mark.tone || undefined}
            initial={false}
            animate={{ y: mark.top, height: mark.height, opacity: mark.shown ? 1 : 0 }}
            transition={mark.glide && !calm ? { ...springs.snap, opacity: { duration: .1 } } : { ...still, opacity: { duration: .1 } }}
          />
          {content}
        </motion.div>
      </div>
    </>
  );
}

type Context = {
  choose: (event: MouseEvent, disabled: boolean | undefined, run?: () => void, keepOpen?: boolean) => void;
  submenu: { key: string; focus: "first" | "none" } | null;
  present: boolean;
  family: RefObject<HTMLElement | null>[];
  openSubmenu: (key: string, byKeyboard: boolean) => void;
  closeSubmenu: (reason: DropdownMenuCloseReason) => void;
  keepSubmenu: () => void;
};

/** A check mark or an icon on one row opens a column for it, and the rows without either start behind that column too. */
const leads = (item: DropdownMenuItem) => item.type === "checkbox" || item.type === "radio" || ("icon" in item && !!item.icon);

/** Rows in order. A label starts a named group that runs to the next label or separator. */
function render(items: readonly DropdownMenuItem[], context: Context) {
  const column = items.some(leads);
  const out: ReactNode[] = [];
  let group: ReactNode[] | null = null;
  items.forEach((item, index) => {
    const key = item.id ?? (("label" in item && item.label) || item.type || "row") + index;
    if (item.type === "label") {
      group = [];
      out.push(<Group key={key} label={item.label}>{group}</Group>);
      return;
    }
    if (item.type === "separator") { group = null; out.push(<div key={key} role="separator" data-menu-part="" className={css.separator} />); return; }
    if (item.type === "radio") { group = null; out.push(<Radio key={key} item={item} choose={context.choose} />); return; }
    const row = item.type === "submenu" ? <Submenu key={key} name={key} item={item} context={context} column={column} />
      : item.type === "custom" ? <div key={key} role="none" data-menu-part="">{item.content}</div>
      : <Row key={key} item={item} choose={context.choose} column={column} />;
    (group ?? out).push(row);
  });
  return out;
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id}>
      <div id={id} data-menu-part="" className={css.heading}>{label}</div>
      {children}
    </div>
  );
}

function Row({ item, choose, column }: { item: DropdownMenuAction | DropdownMenuCheck; choose: Context["choose"]; column: boolean }) {
  const check = item.type === "checkbox" ? item : null;
  const action = item.type === "checkbox" ? null : item;
  const disabled = item.disabled || action?.busy;
  const shared = {
    "data-menu-row": "", tabIndex: -1, className: css.row,
    "aria-disabled": disabled || undefined, "aria-busy": action?.busy || undefined,
    "data-tone": action?.destructive ? "danger" : undefined,
    onClick: (event: MouseEvent) => check
      ? choose(event, disabled, () => check.onChange(!check.checked), check.keepOpen !== false)
      : choose(event, disabled, action?.onSelect, action?.keepOpen)
  };
  const inner = (
    <>
      {check && !item.icon && <Tick shown={check.checked} />}
      {action?.busy ? <span className={css.icon}><span className={css.spinner} /></span>
        : (item.icon || (column && !check)) && <span className={css.icon} aria-hidden="true">{item.icon}</span>}
      <span className={css.text}>
        <span className={css.label}>{item.label}</span>
        {action?.description && <span className={css.description}>{action.description}</span>}
      </span>
      {item.shortcut && <kbd className={css.shortcut} aria-hidden="true">{item.shortcut}</kbd>}
      {check && item.icon && <Tick shown={check.checked} />}
    </>
  );
  if (action?.href && !disabled) return <a {...shared} role="menuitem" href={action.href}>{inner}</a>;
  return (
    <button {...shared} type="button" role={check ? "menuitemcheckbox" : "menuitem"} aria-checked={check ? check.checked : undefined}>
      {inner}
    </button>
  );
}

function Radio({ item, choose }: { item: DropdownMenuRadio; choose: Context["choose"] }) {
  return (
    <Group label={item.label}>
      {item.options.map(option => (
        <button
          key={option.value} type="button" role="menuitemradio" aria-checked={option.value === item.value}
          data-menu-row="" tabIndex={-1} className={css.row} aria-disabled={option.disabled || undefined}
          onClick={event => choose(event, option.disabled, () => item.onChange(option.value), item.keepOpen)}
        >
          {!option.icon && <Tick shown={option.value === item.value} />}
          {option.icon && <span className={css.icon} aria-hidden="true">{option.icon}</span>}
          <span className={css.text}><span className={css.label}>{option.label}</span></span>
          {option.icon && <Tick shown={option.value === item.value} />}
        </button>
      ))}
    </Group>
  );
}

function Tick({ shown }: { shown: boolean }) {
  return (
    <span className={css.tick} data-shown={shown || undefined}>
      <HugeiconsIcon icon={Tick02Icon} {...glyph} strokeWidth={2} />
    </span>
  );
}

function Submenu({ item, name, context, column }: { item: DropdownMenuSubmenu; name: string; context: Context; column: boolean }) {
  const row = useRef<HTMLButtonElement>(null);
  const id = useId();
  // Beside the row when there is room, under it on a phone.
  const narrow = useMediaQuery("(max-width: 520px)");
  const open = context.submenu?.key === name && context.present;
  return (
    <>
      <button
        ref={row} type="button" role="menuitem" data-menu-row="" data-submenu={name} tabIndex={-1} className={css.row}
        aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} aria-disabled={item.disabled || undefined}
        data-open={open || undefined}
        onClick={event => { if (!item.disabled) context.openSubmenu(name, event.detail === 0); }}
      >
        {column && <span className={css.icon} aria-hidden="true">{item.icon}</span>}
        <span className={css.text}><span className={css.label}>{item.label}</span></span>
        <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} className={css.arrow} />
      </button>
      <DropdownMenuPanel
        id={id} open={open} anchor={row} label={item.label} items={item.items} within={context.family}
        focus={context.submenu?.focus ?? "none"} onClose={context.closeSubmenu} onPointerInside={context.keepSubmenu}
        placement={narrow ? { side: "bottom", align: "end", gap: 2 } : { side: "right", align: "start", gap: 2 }}
      />
    </>
  );
}

export default DropdownMenuPanel;
