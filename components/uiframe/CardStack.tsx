/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, useMotionValue, useTransform } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Refresh01Icon, Tick02Icon, UndoIcon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { cx, glyph, springs, VisuallyHidden, useReducedMotion } from "./core";
import css from "./CardStack.module.css";

export type CardStackSide = "left" | "right";
export type CardStackDecision<T> = { item: T; side: CardStackSide };

export type CardStackProps<T> = {
  /** Cards in order; the first is on top. */
  items: T[];
  getKey: (item: T) => string;
  /** Short plain name, used in labels and announcements. */
  getLabel: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  onDecide?: (item: T, side: CardStackSide) => void;
  onUndo?: (item: T, side: CardStackSide) => void;
  onReset?: () => void;
  /** Names of the two actions, on the buttons and on the card while it is dragged. */
  actions?: { left: string; right: string };
  /** Accessible name of the stack. */
  label: string;
  /** Shown once every card is decided. Gets the decisions and a way to start over. */
  renderEmpty?: (decisions: CardStackDecision<T>[], reset: () => void) => ReactNode;
  className?: string;
};

const signs = { left: -1, right: 1 } as const;
const throwAt = 96, flick = 520, away = 460;

export function CardStack<T>({
  items, getKey, getLabel, renderCard, onDecide, onUndo, onReset,
  actions = { left: "Pass", right: "Keep" }, label, renderEmpty, className
}: CardStackProps<T>) {
  const calm = useReducedMotion() ?? false;
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [decided, setDecided] = useState<{ key: string; side: CardStackSide }[]>([]);
  const [message, setMessage] = useState("");
  // The side the last card left to, or is coming back from. Leaving cards read it even after they are gone from the list.
  const [side, setSide] = useState<CardStackSide>("right");
  const [returning, setReturning] = useState<string | null>(null);

  const done = new Map(decided.map(entry => [entry.key, entry.side]));
  const waiting = items.filter(item => !done.has(getKey(item)));
  const top = waiting[0];
  const history: CardStackDecision<T>[] = decided.flatMap(entry => {
    const item = items.find(candidate => getKey(candidate) === entry.key);
    return item === undefined ? [] : [{ item, side: entry.side }];
  });

  // A button turns off when the last card goes, or when there is nothing left to undo. Focus then moves to the stage.
  const finished = top === undefined && items.length > 0, untouched = decided.length === 0;
  useEffect(() => {
    const at = document.activeElement;
    // A button that was just disabled can still be the active element at this point.
    if ((finished && at === document.body) || (at?.matches(":disabled") && root.current?.contains(at))) stage.current?.focus({ preventScroll: true });
  }, [finished, untouched]);

  function decide(next: CardStackSide) {
    if (top === undefined) return;
    setSide(next);
    setReturning(null);
    setDecided([...decided, { key: getKey(top), side: next }]);
    const after = waiting[1];
    setMessage(`${getLabel(top)}: ${actions[next]}. ${after === undefined ? "No cards left." : `Next, ${getLabel(after)}.`}`);
    onDecide?.(top, next);
  }
  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    setSide(last.side);
    setReturning(getKey(last.item));
    setDecided(decided.slice(0, -1));
    setMessage(`${getLabel(last.item)} is back.`);
    onUndo?.(last.item, last.side);
  }
  function reset() {
    setReturning(null);
    setDecided([]);
    setMessage("All cards are back.");
    stage.current?.focus({ preventScroll: true });
    onReset?.();
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      if (!event.repeat) decide(event.key === "ArrowLeft" ? "left" : "right");
    } else if (event.key === "Backspace" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z")) {
      event.preventDefault();
      undo();
    }
  }

  return (
    <div ref={root} className={cx(css.root, className)}>
      <div
        ref={stage}
        role="group"
        tabIndex={0}
        aria-roledescription="card stack"
        aria-label={top === undefined ? label : `${label}. ${getLabel(top)}, ${items.indexOf(top) + 1} of ${items.length}. Left arrow: ${actions.left}. Right arrow: ${actions.right}. Backspace: undo.`}
        className={css.stage}
        onKeyDown={key}
      >
        <AnimatePresence initial={false} custom={signs[side]}>
          {waiting.slice(0, 4).map((item, depth) => (
            <Card
              key={getKey(item)}
              depth={depth}
              order={items.length - items.indexOf(item)}
              calm={calm}
              sign={signs[side]}
              back={returning === getKey(item)}
              actions={actions}
              onDecide={decide}
            >{renderCard(item)}</Card>
          ))}
        </AnimatePresence>
        {top === undefined && (
          <motion.div className={css.empty} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: calm ? 0 : .24, delay: calm ? 0 : .12 }}>
            {renderEmpty ? renderEmpty(history, reset) : (
              <>
                <p>All {items.length} cards reviewed</p>
                <Button variant="secondary" size="sm" onClick={reset}><HugeiconsIcon icon={Refresh01Icon} {...glyph} />Start over</Button>
              </>
            )}
          </motion.div>
        )}
      </div>
      <div className={css.controls}>
        <Button variant="ghost" aria-disabled={!decided.length || undefined} onClick={undo}><HugeiconsIcon icon={UndoIcon} {...glyph} />Undo</Button>
        <Button variant="secondary" aria-disabled={top === undefined || undefined} onClick={() => decide("left")}><HugeiconsIcon icon={Cancel01Icon} {...glyph} />{actions.left}</Button>
        <Button aria-disabled={top === undefined || undefined} onClick={() => decide("right")}><HugeiconsIcon icon={Tick02Icon} {...glyph} />{actions.right}</Button>
      </div>
      <VisuallyHidden role="status">{message}</VisuallyHidden>
    </div>
  );
}

function Card({ depth, order, calm, sign, back, actions, onDecide, children }: {
  depth: number; order: number; calm: boolean; sign: number; back: boolean;
  actions: { left: string; right: string }; onDecide: (side: CardStackSide) => void; children: ReactNode;
}) {
  const present = useIsPresent();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-300, 0, 300], [-9, 0, 9]);
  const left = useTransform(x, [-throwAt, -24], [1, 0]);
  const right = useTransform(x, [24, throwAt], [0, 1]);
  const [held, setHeld] = useState(false);
  const top = depth === 0 && present;
  const rest = { x: 0, y: calm ? 0 : depth * 11, scale: calm ? 1 : 1 - depth * .05, opacity: depth > 2 ? 0 : 1 };
  return (
    <motion.div
      className={css.card}
      data-top={top || undefined}
      data-lifted={held || !present || undefined}
      aria-hidden={!top || undefined}
      inert={!top}
      style={{ x, rotate: calm ? 0 : rotate, zIndex: order }}
      variants={{
        gone: (to: number) => calm ? { opacity: 0, transition: { duration: .12 } } : { x: to * away, opacity: 0, transition: { x: springs.settle, opacity: { duration: .26 } } }
      }}
      custom={sign}
      initial={back ? (calm ? { opacity: 0 } : { x: sign * away, opacity: 0 }) : { ...rest, opacity: 0 }}
      animate={rest}
      exit="gone"
      transition={calm ? { duration: .12 } : springs.move}
      drag={top ? "x" : false}
      dragSnapToOrigin
      dragElastic={1}
      dragConstraints={{ left: 0, right: 0 }}
      onDragStart={() => setHeld(true)}
      onDragEnd={(_, info) => {
        setHeld(false);
        const far = Math.abs(info.offset.x) > throwAt, fast = Math.abs(info.velocity.x) > flick && info.velocity.x * info.offset.x > 0;
        if (far || fast) onDecide(info.offset.x > 0 ? "right" : "left");
      }}
    >
      <div className={css.face}>{children}</div>
      <motion.span className={css.stamp} data-side="left" style={{ opacity: left }} aria-hidden="true"><HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />{actions.left}</motion.span>
      <motion.span className={css.stamp} data-side="right" style={{ opacity: right }} aria-hidden="true"><HugeiconsIcon icon={Tick02Icon} {...glyph} size={14} />{actions.right}</motion.span>
    </motion.div>
  );
}

export default CardStack;
