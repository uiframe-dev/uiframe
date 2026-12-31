/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type HTMLAttributes, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode, type Ref, type RefObject } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { mergeRefs, Portal, useAnchored, useDismiss, type Align, type Side, useReducedMotion } from "./core";
import { PopoverTrigger } from "./PopoverTrigger";
import css from "./Tooltip.module.css";

export type TooltipProps = Omit<HTMLAttributes<HTMLElement>, "content" | "children"> & {
  /** A short phrase. Never the only place an instruction lives: on touch only a passive help mark
   *  (`<span tabIndex={0}>`) opens it, buttons and links keep their tap. */
  content: ReactNode;
  /** One focusable control. */
  children: ReactElement;
  /** Key hint shown after the text. */
  shortcut?: string;
  side?: Side;
  align?: Align;
  /** Milliseconds of hover before it opens. Moving on to a neighbour skips the wait. */
  delay?: number;
  ref?: Ref<HTMLElement>;
};

// Shared by every tooltip on the page: right after one was visible, the next opens without waiting.
let visible = 0, lastSeen = -Infinity;
const warm = () => visible > 0 || performance.now() - lastSeen < 300;

/** Words that change while the tooltip is open crossfade, and the bubble follows their new width. */
function Words({ text }: { text: string }) {
  const calm = useReducedMotion();
  const box = useRef<HTMLSpanElement>(null);
  const before = useRef<number | null>(null);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const from = before.current, to = node.offsetWidth;
    before.current = to;
    if (from === null || from === to || calm || !node.animate) return;
    const grow = node.animate([{ width: from + "px" }, { width: to + "px" }], { duration: 220, easing: "cubic-bezier(.22, 1, .36, 1)" });
    return () => grow.cancel();
  }, [text, calm]);
  return (
    <span ref={box} className={css.words}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text} className={css.line} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: calm ? 0 : .08 } }} transition={{ duration: calm ? 0 : .18 }}
        >{text}</motion.span>
      </AnimatePresence>
    </span>
  );
}

type BubbleProps = {
  id: string; anchor: RefObject<HTMLElement | null>; side: Side; align: Align; quick: boolean;
  onClose: () => void; onEnter: () => void; onLeave: () => void; children: ReactNode;
};

function Bubble({ id, anchor, side, align, quick, onClose, onEnter, onLeave, children }: BubbleProps) {
  const frame = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  const calm = useReducedMotion();
  const place = useAnchored(anchor, frame, true, { side, align, gap: 8 });
  useDismiss(present, onClose, [frame, anchor]);
  useEffect(() => {
    if (!present) return;
    visible++;
    return () => { visible--; lastSeen = performance.now(); };
  }, [present]);
  const { transformOrigin, ...position } = place.style;
  const drift = quick || calm ? {} : { scale: .97, x: side === "left" ? 3 : side === "right" ? -3 : 0, y: side === "top" ? 3 : side === "bottom" ? -3 : 0 };
  return (
    <div
      ref={frame} id={id} role="tooltip" className={css.frame} data-side={place.side}
      style={{ ...position, pointerEvents: present ? undefined : "none" }}
      onPointerEnter={onEnter} onPointerLeave={onLeave}
    >
      <motion.div
        className={css.bubble} style={{ transformOrigin }}
        initial={{ opacity: 0, ...drift }} animate={{ opacity: 1, scale: 1, x: 0, y: 0 }} exit={{ opacity: 0, transition: { duration: calm ? 0 : .1 } }}
        transition={{ duration: calm ? 0 : quick ? .08 : .16, ease: [.2, .8, .2, 1] }}
      >{children}</motion.div>
    </div>
  );
}

/** Names or explains a control on hover and keyboard focus. */
export function Tooltip({ content, children, shortcut, side = "top", align = "center", delay = 200, ref, ...rest }: TooltipProps) {
  const anchor = useRef<HTMLElement>(null);
  const [state, setState] = useState<{ open: boolean; quick: boolean }>({ open: false, quick: false });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tapped = useRef<boolean | null>(null);
  const id = useId();
  const [refs] = useState(() => (node: HTMLElement | null) => mergeRefs(anchor, ref)(node));
  useEffect(() => () => clearTimeout(timer.current), []);

  function show(wait: number) {
    clearTimeout(timer.current);
    if (state.open) return;
    const quick = warm();
    timer.current = setTimeout(() => setState({ open: true, quick }), quick ? 0 : wait);
  }
  function hide(wait = 0) {
    clearTimeout(timer.current);
    if (wait) timer.current = setTimeout(() => setState(old => ({ ...old, open: false })), wait);
    else setState(old => old.open ? { ...old, open: false } : old);
  }

  return (
    <>
      <PopoverTrigger
        {...rest} ref={refs} aria-describedby={[rest["aria-describedby"], state.open && id].filter(Boolean).join(" ") || undefined}
        onPointerEnter={(event: PointerEvent<HTMLElement>) => { rest.onPointerEnter?.(event); if (event.pointerType !== "touch") show(delay); }}
        onPointerLeave={(event: PointerEvent<HTMLElement>) => { rest.onPointerLeave?.(event); if (event.pointerType !== "touch") hide(80); }}
        onPointerDown={(event: PointerEvent<HTMLElement>) => { rest.onPointerDown?.(event);
          // A help mark that does nothing itself (a focusable span) toggles on tap. Buttons and links keep their own tap.
          tapped.current = event.pointerType === "touch" && event.currentTarget.matches("span[tabindex]:not([role='button'], [role='link'])") ? !state.open : null;
          hide();
        }}
        onClick={(event: MouseEvent<HTMLElement>) => {
          rest.onClick?.(event);
          if (tapped.current) setState({ open: true, quick: true });
          tapped.current = null;
        }}
        onFocus={(event: FocusEvent<HTMLElement>) => { rest.onFocus?.(event); if (event.currentTarget.matches(":focus-visible")) show(0); }}
        onBlur={(event: FocusEvent<HTMLElement>) => { rest.onBlur?.(event); hide(); }}
      >{children}</PopoverTrigger>
      <Portal>
        <AnimatePresence>
          {state.open && (
            <Bubble
              key="tip" id={id} anchor={anchor} side={side} align={align} quick={state.quick}
              onClose={() => hide()} onEnter={() => clearTimeout(timer.current)} onLeave={() => hide(80)}
            >{typeof content === "string" ? <Words text={content} /> : content}{shortcut && <kbd className={css.key}>{shortcut}</kbd>}</Bubble>
          )}
        </AnimatePresence>
      </Portal>
    </>
  );
}

export default Tooltip;
