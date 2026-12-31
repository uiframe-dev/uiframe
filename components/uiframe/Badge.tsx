/* UIFrame. MIT licence. */
"use client";

import { Fragment, isValidElement, useLayoutEffect, useRef, type ComponentPropsWithRef, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { cx, springs, useReducedMotion } from "./core";
import css from "./Badge.module.css";

export type BadgeTone = "neutral" | "blue" | "green" | "amber" | "red";
export type BadgeColor = "teal" | "sky" | "violet" | "orchid" | "rose" | "amber";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeProps = Omit<ComponentPropsWithRef<"span">, "color" | "children"> & {
  /** What the label means. Use it for status. */
  tone?: BadgeTone;
  /** A categorical colour for labels without a status, such as teams or tags. Replaces the tone. */
  color?: BadgeColor;
  /** 20, 24 or 28px tall. */
  size?: BadgeSize;
  dot?: boolean;
  /** Sits before the label and is scaled to the size. Replaces the dot. Decorative: the label carries the meaning. */
  icon?: ReactNode;
  /** Drops the hairline edge. */
  borderless?: boolean;
  shape?: "pill" | "square";
  /** Adds a remove button. The list of badges is yours: take this one out, and move focus to a neighbour. */
  onRemove?: () => void;
  /** Accessible name of the remove button. Needed when the label is not plain text. */
  removeLabel?: string;
  children: ReactNode;
};

/** The label as text, or null when it holds elements that must not be rebuilt on change. */
function plain(node: ReactNode): string | null {
  if (node == null || typeof node === "boolean") return "";
  if (Array.isArray(node)) {
    const parts = node.map(plain);
    return parts.includes(null) ? null : parts.join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) return node.type === Fragment ? plain(node.props.children) : null;
  return typeof node === "object" ? null : String(node);
}

const widthOf = (node: HTMLElement) => parseFloat(getComputedStyle(node).width) || 0;
const glideOver = { duration: 260, easing: "cubic-bezier(.22, 1, .36, 1)" };

/** Rolls the old text out of the top and the new text in from below while the frame glides to the new width. */
function useRoll(text: string | null) {
  const frame = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const shown = useRef<HTMLSpanElement | null>(null);
  const glide = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const box = frame.current, now = line.current, old = shown.current;
    shown.current = now;
    if (!box || !now || !old || old === now || !box.animate) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const midway = glide.current?.playState === "running" ? widthOf(box) : null;
    glide.current?.cancel();
    const ghost = old.cloneNode(true) as HTMLElement;
    ghost.className = css.leaving;
    ghost.setAttribute("aria-hidden", "true");
    box.append(ghost);
    glide.current = box.animate([{ width: (midway ?? widthOf(ghost)) + "px" }, { width: widthOf(box) + "px" }], glideOver);
    // No ellipsis while the frame is still narrower than the new text.
    box.dataset.gliding = "";
    glide.current.onfinish = () => { delete box.dataset.gliding; };
    now.animate([{ opacity: 0, transform: "translateY(70%)" }, { opacity: 1, transform: "none" }], glideOver);
    ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-70%)" }],
      { duration: 160, easing: "ease-out", fill: "forwards" }).onfinish = () => ghost.remove();
  }, [text]);
  return { frame, line };
}

/** Counts drawings: the same icon keeps its number between renders, another one gets the next. */
function useDrawing(icon: ReactNode): number {
  const last = useRef<{ type: unknown; shape: unknown; count: number }>({ type: undefined, shape: undefined, count: 0 });
  const element = isValidElement<{ icon?: unknown }>(icon) ? icon : null;
  const type = element?.type ?? typeof icon, shape = element?.props.icon;
  if (last.current.type !== type || last.current.shape !== shape) last.current = { type, shape, count: last.current.count + 1 };
  return last.current.count;
}

/** The icon in its slot. A new drawing fades over the old one. */
function Glyph({ children }: { children: ReactNode }) {
  const calm = !!useReducedMotion();
  const drawing = useDrawing(children);
  const away = { opacity: 0, scale: calm ? 1 : .6 };
  return (
    <span className={css.icon} aria-hidden="true">
      <AnimatePresence initial={false}>
        <motion.span key={drawing} className={css.glyph} initial={away} animate={{ opacity: 1, scale: 1 }}
          exit={{ ...away, transition: { duration: calm ? 0 : .12 } }} transition={calm ? { duration: 0 } : springs.snap}>{children}</motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Badge({
  tone = "neutral", color, size = "md", dot = false, icon, borderless = false, shape = "pill", onRemove, removeLabel, className, children, ...rest
}: BadgeProps) {
  const text = plain(children);
  const { frame, line } = useRoll(text);
  const hasIcon = icon != null && icon !== false;
  return (
    <span {...rest} className={cx(
      css.badge, css[color ?? tone], size !== "md" && css[size], shape === "square" && css.square,
      borderless && css.borderless, hasIcon && css.marked, onRemove && css.removable, className
    )}>
      {hasIcon ? <Glyph>{icon}</Glyph> : dot && <i className={css.dot} aria-hidden="true" />}
      <span ref={frame} className={css.text}>
        {text === null ? children : <span key={text} ref={line} className={css.line}>{children}</span>}
      </span>
      {onRemove && (
        <button type="button" className={css.remove} aria-label={removeLabel ?? (text ? `Remove ${text}` : "Remove")} onClick={onRemove}>
          <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} aria-hidden />
        </button>
      )}
    </span>
  );
}

export default Badge;
