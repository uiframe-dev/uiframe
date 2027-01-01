/* UIFrame. MIT licence. */
"use client";

import { useEffect, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode, type Ref } from "react";
import css from "./Button.module.css";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  /** Square icon button. Give it an aria-label. */
  iconOnly?: boolean;
  /** Shows a spinner in place of the label. The button keeps its width and its focus, and ignores presses. */
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

function signature(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (Array.isArray(node)) return node.map(signature).join("");
  if (typeof node === "object") {
    return "props" in node ? "\u0001" + signature((node.props as { children?: ReactNode }).children) : "";
  }
  return String(node);
}

export function Button({
  variant = "primary", size = "md", iconOnly = false, loading = false,
  className, children, onClick, type = "button", ref, ...rest
}: ButtonProps) {
  const slot = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const previous = useRef<number | null>(null);
  const shown = useRef<HTMLSpanElement | null>(null);
  const settled = useRef(false), square = useRef(iconOnly);
  const text = signature(children);
  useEffect(() => { const wait = setTimeout(() => { settled.current = true; }, 200); return () => clearTimeout(wait); }, []);
  // A layout that finds its width, or a word that gives way to an icon, is not a change worth showing.
  const plain = () => !settled.current || square.current !== iconOnly;

  // The label that just left stays for a moment as a picture of itself, fading out where it stood.
  // It is a copy, not a second render, so nothing inside it runs twice.
  useLayoutEffect(() => {
    const box = slot.current, old = shown.current;
    shown.current = label.current;
    if (!box || !old || old === label.current || !box.animate || plain()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Behind a spinner the old label was already out of sight.
    if (Number(getComputedStyle(box).opacity) < .5) return;
    const ghost = old.cloneNode(true) as HTMLElement;
    ghost.className = css.leaving;
    ghost.setAttribute("aria-hidden", "true");
    box.append(ghost);
    ghost.animate(
      [{ opacity: 1, filter: "blur(0)" }, { opacity: 0, filter: "blur(3px)" }],
      { duration: 160, easing: "ease-out", fill: "forwards" }
    ).onfinish = () => ghost.remove();
  }, [text]);

  // When the label changes ("Save changes" to "Saved") the button glides to its new width instead of snapping.
  useLayoutEffect(() => {
    const box = slot.current, inner = label.current;
    if (!box || !inner) return;
    const next = inner.getBoundingClientRect().width;
    const from = previous.current;
    previous.current = next;
    if (from === null || Math.abs(from - next) < .5 || plain()) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !box.animate) return;
    const glide = box.animate(
      [{ width: from + "px" }, { width: next + "px" }],
      { duration: 240, easing: "cubic-bezier(.22, 1, .36, 1)" }
    );
    return () => glide.cancel();
  }, [text]);
  useLayoutEffect(() => { square.current = iconOnly; });

  return (
    <button
      {...rest}
      ref={ref}
      type={type}
      className={[css.button, css[variant], css[size], iconOnly && css.icon, className].filter(Boolean).join(" ")}
      aria-busy={loading || undefined}
      aria-disabled={loading || rest["aria-disabled"] || undefined}
      data-loading={loading || undefined}
      onClick={loading ? event => event.preventDefault() : onClick}
    >
      <span ref={slot} className={css.slot}>
        <span ref={label} key={text} className={css.label}>{children}</span>
      </span>
      {loading && <span className={css.spinner} aria-hidden="true" />}
    </button>
  );
}

export default Button;
