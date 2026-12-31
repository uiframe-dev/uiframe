/* UIFrame. MIT licence. */
"use client";

import {
  Children, createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState,
  type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode
} from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { AnimatePresence, animate, motion, useIsPresent, useMotionValue, useTransform } from "motion/react";
import { Button } from "./Button";
import { DropdownMenuPanel } from "./DropdownMenuPanel";
import { Tooltip } from "./Tooltip";
import { cx, glyph, springs, useDismiss, useReducedMotion } from "./core";
import css from "./SwipeActions.module.css";

export type SwipeActionsItem = {
  label: string;
  icon: ReactNode;
  tone?: "neutral" | "accent" | "danger";
  /** Runs on a full swipe, a tap or a menu choice. Remove the row from your list here, unless `stays` is set. */
  onSelect: () => void;
  /** The row returns to its place afterwards, for actions like "Mark as read". */
  stays?: boolean;
};

export type SwipeActionsProps = {
  /** Accessible name of the list. */
  label: string;
  /** `SwipeActionsRow` elements with stable keys. */
  children?: ReactNode;
  /** Shown when there are no rows. */
  placeholder?: ReactNode;
  /** No edge, radius or background, for use inside another surface. */
  flush?: boolean;
  className?: string;
};

export type SwipeActionsRowProps = {
  /** Names the row's menu button, for example the message subject. */
  label: string;
  /** Under the left edge, revealed by swiping right. The first one is outermost. */
  leading?: readonly SwipeActionsItem[];
  /** Under the right edge, revealed by swiping left. The last one is outermost. */
  trailing?: readonly SwipeActionsItem[];
  /** Lets a long swipe run the outermost action. */
  fullSwipe?: boolean;
  children: ReactNode;
  className?: string;
};

type Edge = "leading" | "trailing";
type Pick = { edge: Edge; index: number };
type Group = { openId: string | null; open: (id: string, node: HTMLElement) => void; close: (id?: string) => void };

/** Width of one action while a row rests open. */
const STOP = 76;
/** Travel before a press counts as a swipe rather than a tap or a scroll. */
const SLOP = 8;
/** Release speed, in px per second, that counts as a flick. */
const FLICK = 900;

const GroupContext = createContext<Group>({ openId: null, open: () => {}, close: () => {} });

export function SwipeActions({ label, children, placeholder, flush = false, className }: SwipeActionsProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const row = useRef<HTMLElement | null>(null);
  const open = useCallback((id: string, node: HTMLElement) => { row.current = node; setOpenId(id); }, []);
  const close = useCallback((id?: string) => setOpenId(old => id === undefined || old === id ? null : old), []);
  useDismiss(openId !== null, () => setOpenId(null), [row]);
  const group = useMemo(() => ({ openId, open, close }), [openId, open, close]);
  return (
    <GroupContext.Provider value={group}>
      <div className={cx(css.root, flush && css.flush, className)}>
        <ul role="list" aria-label={label} tabIndex={-1} className={css.list}>
          <AnimatePresence initial={false}>{children}</AnimatePresence>
        </ul>
        {Children.count(children) === 0 && placeholder}
      </div>
    </GroupContext.Provider>
  );
}

export function SwipeActionsRow({
  label, leading = [], trailing = [], fullSwipe = true, children, className
}: SwipeActionsRowProps) {
  const { openId, open, close } = useContext(GroupContext);
  const id = useId();
  const calm = !!useReducedMotion();
  const present = useIsPresent();
  const row = useRef<HTMLLIElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const leadingWidth = useTransform(x, value => Math.max(0, value));
  const trailingWidth = useTransform(x, value => Math.max(0, -value));
  /** The action that has taken over its whole side: armed by a long swipe, or chosen. */
  const [taken, setTaken] = useState<Pick | null>(null);
  const armed = useRef(false);
  const leaving = useRef(false);
  const suppressClick = useRef(false);
  const rescue = useRef(0);
  const drag = useRef<{
    pointer: number; x: number; y: number; from: number; swiping: boolean; onContent: boolean;
    time: number; at: number; speed: number;
  } | null>(null);

  const listOf = (edge: Edge) => edge === "leading" ? leading : trailing;
  const restOf = (edge: Edge) => listOf(edge).length * STOP;
  const width = () => row.current?.offsetWidth ?? 320;
  const commitAt = (edge: Edge) => Math.max(restOf(edge) + 48, width() * .55);

  function settle(target: number, speed = 0) {
    armed.current = false;
    const landed = () => { if (target === 0) setTaken(null); };
    if (calm) { x.jump(target); landed(); }
    // Heading home the spring never crosses zero, or the other side's actions would flash.
    else animate(x, target, { ...springs.move, velocity: target === 0 ? 0 : speed, onComplete: landed });
    if (target !== 0) { setTaken(null); if (row.current) open(id, row.current); }
    else close(id);
  }

  function run({ edge, index }: Pick, moveFocus = false) {
    const action = listOf(edge)[index];
    if (!action || leaving.current) return;
    armed.current = false;
    if (action.stays) {
      setTaken({ edge, index });
      action.onSelect();
      settle(0);
      return;
    }
    setTaken({ edge, index });
    leaving.current = true;
    const node = row.current;
    if (node) {
      node.dataset.leaving = "";
      if (moveFocus || node.contains(document.activeElement)) focusNeighbour(node);
    }
    const end = (edge === "leading" ? 1 : -1) * width();
    if (calm) x.jump(end); else animate(x, end, springs.settle);
    close(id);
    action.onSelect();
    // A host that keeps the row after all gets it back, instead of an empty band of colour.
    window.clearTimeout(rescue.current);
    rescue.current = window.setTimeout(comeBack, 1200);
  }

  function comeBack() {
    if (!leaving.current) return;
    leaving.current = false;
    window.clearTimeout(rescue.current);
    if (row.current) delete row.current.dataset.leaving;
    settle(0);
  }
  const back = useRef(comeBack);
  back.current = comeBack;
  // An undo can bring the row back while it is still on its way out.
  useEffect(() => { if (present) back.current(); }, [present]);
  useEffect(() => () => { window.clearTimeout(rescue.current); close(id); }, [close, id]);

  // Another row opened, or something outside was pressed.
  const home = useRef(settle);
  home.current = settle;
  useEffect(() => {
    if (openId !== id && !leaving.current && !drag.current?.swiping && x.get() !== 0) home.current(0);
  }, [openId, id, x]);

  /** Follows the finger one to one up to the last stop, then gives way more and more slowly. */
  function pull(raw: number) {
    const edge: Edge = raw > 0 ? "leading" : "trailing";
    const count = listOf(edge).length, reach = Math.abs(raw);
    const limit = !count ? 0 : fullSwipe ? width() : restOf(edge);
    if (reach <= limit) return raw;
    return Math.sign(raw) * (limit + (count ? 60 : 24) * (1 - Math.exp((limit - reach) / 120)));
  }

  function arm(value: number, touch: boolean) {
    const edge: Edge = value > 0 ? "leading" : "trailing";
    const limit = commitAt(edge);
    const next = fullSwipe && listOf(edge).length > 0 && Math.abs(value) > (armed.current ? limit - 20 : limit);
    if (next === armed.current) return;
    armed.current = next;
    setTaken(next ? { edge, index: edge === "leading" ? 0 : trailing.length - 1 } : null);
    if (next && touch) navigator.vibrate?.(8);
  }

  function press(event: ReactPointerEvent<HTMLLIElement>) {
    suppressClick.current = false;
    // The menu is a portal: its events bubble here through React, not through the page.
    if (!event.currentTarget.contains(event.target as Node)) return;
    if (leaving.current || !event.isPrimary || event.button !== 0) return;
    x.stop();
    drag.current = {
      pointer: event.pointerId, x: event.clientX, y: event.clientY, from: x.get(), swiping: false,
      onContent: !!content.current?.contains(event.target as Node), time: event.timeStamp, at: event.clientX, speed: 0
    };
  }

  function move(event: ReactPointerEvent<HTMLLIElement>) {
    const now = drag.current;
    if (!now || now.pointer !== event.pointerId) return;
    if (!now.swiping) {
      const dx = event.clientX - now.x, dy = event.clientY - now.y;
      if (Math.hypot(dx, dy) < SLOP) return;
      if (Math.abs(dy) > Math.abs(dx)) { drag.current = null; rest(); return; }
      now.swiping = true;
      now.x = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.swiping = "";
      open(id, event.currentTarget);
    }
    const elapsed = event.timeStamp - now.time;
    if (elapsed > 0) now.speed = now.speed * .4 + (event.clientX - now.at) / elapsed * 1000 * .6;
    now.time = event.timeStamp;
    now.at = event.clientX;
    const value = pull(now.from + event.clientX - now.x);
    x.set(value);
    arm(value, event.pointerType === "touch");
  }

  /** Goes to whichever stop is nearer, counting where the release speed would have carried the row. */
  function rest(speed = 0) {
    const value = x.get();
    if (value === 0) { close(id); return; }
    const edge: Edge = value > 0 ? "leading" : "trailing", way = Math.sign(value), stop = restOf(edge);
    settle(Math.abs(value) + speed * way * .12 > stop / 2 ? way * stop : 0, speed);
  }

  function release(event: ReactPointerEvent<HTMLLIElement>) {
    const now = drag.current;
    if (!now || now.pointer !== event.pointerId) return;
    drag.current = null;
    if (!now.swiping) {
      if (event.type === "pointercancel") rest();
      // A tap on an open row puts it away instead of acting on what is underneath.
      else if (now.onContent && Math.abs(x.get()) > .5) { suppressClick.current = true; settle(0); }
      return;
    }
    suppressClick.current = true;
    delete event.currentTarget.dataset.swiping;
    const speed = event.type === "pointercancel" || event.timeStamp - now.time > 80 ? 0 : now.speed;
    const value = x.get(), edge: Edge = value > 0 ? "leading" : "trailing", outward = speed * Math.sign(value);
    const flicked = Math.abs(value) > restOf(edge) && outward > FLICK;
    if (event.type !== "pointercancel" && fullSwipe && listOf(edge).length && outward > -FLICK && (armed.current || flicked)) {
      run({ edge, index: edge === "leading" ? 0 : trailing.length - 1 });
    } else rest(speed);
  }

  function click(event: ReactMouseEvent) {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  const choices = [
    ...leading.map((action, index) => ({ action, edge: "leading" as const, index })),
    ...trailing.map((action, index) => ({ action, edge: "trailing" as const, index }))
  ];

  const rail = (edge: Edge) => (
    // The same actions are in the row's menu, so this side stays out of the reading and tab order.
    <motion.div className={cx(css.rail, css[edge])} aria-hidden="true" style={{ width: edge === "leading" ? leadingWidth : trailingWidth }}
      data-taken={taken?.edge === edge || undefined}>
      {listOf(edge).map((action, index) => (
        <button key={action.label} type="button" tabIndex={-1} className={css.action} data-tone={action.tone ?? "neutral"}
          data-chosen={(taken?.edge === edge && taken.index === index) || undefined} onClick={() => run({ edge, index })}>
          <span className={css.face}>{action.icon}<span className={css.caption}>{action.label}</span></span>
        </button>
      ))}
    </motion.div>
  );

  return (
    <motion.li
      ref={row}
      className={cx(css.row, className)}
      // `animate` is in the server's markup, where the motion setting is unknown, so it is the same either way.
      initial={{ height: calm ? "auto" : 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={calm ? { opacity: 0 } : { height: 0, opacity: 0, transition: { height: { ...springs.settle, delay: .12 }, opacity: { duration: .12, delay: .16 } } }}
      transition={calm ? { duration: 0 } : { height: springs.settle, opacity: { duration: .18 } }}
      onPointerDown={press} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onClickCapture={click}
    >
      {leading.length > 0 && rail("leading")}
      {trailing.length > 0 && rail("trailing")}
      <motion.div ref={content} className={css.content} style={{ x }}>
        <div className={css.body}>{children}</div>
        {choices.length > 0 && <RowMenu label={label} choices={choices} onPick={pick => run(pick, true)} />}
      </motion.div>
    </motion.li>
  );
}

/** Hands focus to the closest row that is staying, or to the list when none is. */
function focusNeighbour(row: HTMLElement) {
  for (const step of ["nextElementSibling", "previousElementSibling"] as const) {
    let node = row[step] as HTMLElement | null;
    while (node && node.dataset.leaving !== undefined) node = node[step] as HTMLElement | null;
    const target = node?.querySelector<HTMLElement>("[data-row-menu]");
    if (target) { target.focus({ preventScroll: true }); return; }
  }
  row.parentElement?.focus({ preventScroll: true });
}

function RowMenu({ label, choices, onPick }: {
  label: string; choices: (Pick & { action: SwipeActionsItem })[]; onPick: (pick: Pick) => void;
}) {
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState<"first" | "panel">("first");
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  return (
    <>
      <Tooltip content="More actions">
        <Button
          ref={trigger} variant="ghost" size="sm" iconOnly data-row-menu="" aria-label={`More actions for ${label}`}
          aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined}
          onPointerEnter={event => { if (open) event.preventDefault(); }}
          onClick={event => { setFocus(event.detail === 0 ? "first" : "panel"); setOpen(!open); }}
          onKeyDown={event => { if (event.key === "ArrowDown") { event.preventDefault(); setFocus("first"); setOpen(true); } }}
        >
          <HugeiconsIcon {...glyph} icon={MoreHorizontalIcon} />
        </Button>
      </Tooltip>
      <DropdownMenuPanel
        id={id} open={open} onClose={() => setOpen(false)} anchor={trigger} label={`Actions for ${label}`} focus={focus}
        placement={{ side: "bottom", align: "end" }}
        items={choices.map(({ action, edge, index }) => ({
          id: edge + index, label: action.label, icon: action.icon, destructive: action.tone === "danger",
          onSelect: () => onPick({ edge, index })
        }))}
      />
    </>
  );
}

export default SwipeActions;
