/* UIFrame. MIT licence. */
"use client";

import { useCallback, useEffect, useRef, useState, type FocusEvent, type PointerEvent, type RefObject } from "react";
import { motion } from "motion/react";
import { VisuallyHidden, springs, useReducedMotion, useIsoLayoutEffect } from "./core";

type Mark = { x: number; y: number; width: number; height: number; glide: boolean };

/** Tracks which button of a group is under the pointer or holds keyboard focus. Buttons carry `data-mark="<key>"`.
 *  Spread `handlers` on the group and render ButtonGroupHighlight inside it with `mark` and `pressed`. */
export function useButtonGroupHighlight(root: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const [mark, setMark] = useState<Mark | null>(null);
  const how = useRef<{ glide: boolean; by: "pointer" | "keys" }>({ glide: false, by: "pointer" });

  const find = useCallback((target: EventTarget) => {
    const node = target instanceof Element ? target.closest<HTMLElement>("[data-mark]") : null;
    return node && root.current?.contains(node) && !node.matches("[aria-disabled='true'],:disabled") ? node.dataset.mark! : null;
  }, [root]);

  const go = (key: string | null, by: "pointer" | "keys") => {
    if (key === active) return;
    how.current = { glide: by === "pointer" && active !== null, by };
    setActive(key);
  };

  // Measured against the group at sub-pixel precision, and again whenever the group or the button changes size.
  useIsoLayoutEffect(() => {
    const group = root.current;
    const node = active === null ? null : Array.from(group?.querySelectorAll<HTMLElement>("[data-mark]") ?? []).find(item => item.dataset.mark === active);
    if (!group || !node) return;
    const measure = (glide: boolean) => {
      const outer = group.getBoundingClientRect(), box = node.getBoundingClientRect();
      setMark({
        x: box.left - outer.left - group.clientLeft + group.scrollLeft, y: box.top - outer.top - group.clientTop + group.scrollTop,
        width: box.width, height: box.height, glide
      });
    };
    measure(how.current.glide);
    let first = true;
    const watch = new ResizeObserver(() => { if (first) first = false; else measure(false); });
    watch.observe(group);
    watch.observe(node);
    return () => watch.disconnect();
  }, [active, root]);

  // A release outside the group still ends the press.
  useEffect(() => {
    if (!pressed) return;
    const up = (event: globalThis.PointerEvent) => {
      setPressed(false);
      if (event.pointerType === "touch") setActive(null);
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, [pressed]);

  const handlers = {
    // Over a gap or a disabled button the highlight stays where it was.
    onPointerOver: (event: PointerEvent) => {
      const key = event.pointerType === "touch" ? null : find(event.target);
      if (key !== null) go(key, "pointer");
    },
    onPointerLeave: () => { if (!pressed) go(null, "pointer"); },
    onPointerDown: (event: PointerEvent) => {
      const key = find(event.target);
      if (key === null) return;
      if (event.pointerType === "touch") go(key, "keys");
      setPressed(true);
    },
    onFocus: (event: FocusEvent) => { if (event.target.matches(":focus-visible")) go(find(event.target), "keys"); },
    onBlur: () => { if (how.current.by === "keys") go(null, "keys"); }
  };
  return { active, pressed: pressed && active !== null, mark: active === null && mark ? { ...mark, glide: false } : mark, shown: active !== null, handlers };
}

export type ButtonGroupHighlightProps = { mark: Mark | null; shown: boolean; pressed: boolean; className?: string };

/** The one moving surface under a group of buttons. */
export function ButtonGroupHighlight({ mark, shown, pressed, className }: ButtonGroupHighlightProps) {
  const calm = useReducedMotion();
  if (!mark) return null;
  const { glide, ...box } = mark;
  const fade = { duration: shown ? .1 : .16 };
  return (
    <motion.span
      className={className} aria-hidden="true" data-pressed={pressed || undefined}
      initial={{ ...box, opacity: 0 }} animate={{ ...box, opacity: shown ? 1 : 0 }}
      transition={glide && !calm ? { ...springs.snap, opacity: fade } : { duration: 0, opacity: fade }}
    />
  );
}

/** One press: which button, and the label it had at that moment. Pass a new object per press. */
export type ButtonGroupPress = { id: string; from: string };

/** Announces the label a press leads to, such as "Copied". The quiet return to the label before it is not read.
 *  `message` is the current label of the pressed button. */
export function ButtonGroupResult({ press, message }: { press: ButtonGroupPress | null; message: string }) {
  const [said, setSaid] = useState("");
  const last = useRef<{ press: ButtonGroupPress; rest: string } | null>(null);
  useEffect(() => {
    if (!press) return;
    const before = last.current;
    // A second press while the confirmation still shows keeps the resting label of the first.
    const same = before && (before.press === press || (before.press.id === press.id && message === press.from));
    const rest = same ? before.rest : press.from;
    last.current = { press, rest };
    setSaid(message === rest ? "" : message);
  }, [press, message]);
  return <VisuallyHidden role="status">{said}</VisuallyHidden>;
}

export default ButtonGroupHighlight;
