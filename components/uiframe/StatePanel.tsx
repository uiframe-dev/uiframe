/* UIFrame. MIT licence. */
"use client";

import { Fragment, isValidElement, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "./core";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, AlertCircleIcon, InboxIcon, InformationCircleIcon } from "@hugeicons/core-free-icons";
import css from "./StatePanel.module.css";

export type StatePanelTone = "neutral" | "accent" | "warning" | "danger";
export type StatePanelProps = {
  /** Replaces the default glyph for the tone. Pass null for no icon. */
  icon?: ReactNode;
  tone?: StatePanelTone;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  size?: "md" | "sm";
  live?: "polite" | "assertive" | "off";
  /** Makes the panel a named region that screen readers can jump to. */
  label?: string;
  className?: string;
};

const glyphs = {
  neutral: InboxIcon, accent: InformationCircleIcon, warning: Alert02Icon, danger: AlertCircleIcon
};
const roles = { polite: "status", assertive: "alert", off: undefined };

/** The copy as text, or null when it holds elements that must not be rebuilt on change. */
function plain(node: ReactNode): string | null {
  if (node == null || typeof node === "boolean") return "";
  if (Array.isArray(node)) {
    const parts = node.map(plain);
    return parts.includes(null) ? null : parts.join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) return node.type === Fragment ? plain(node.props.children) : null;
  return typeof node === "object" ? null : String(node);
}

const names = new WeakMap<object, number>();
let named = 0;
function nameOf(value: unknown): string {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) return String(value);
  if (!names.has(value)) names.set(value, ++named);
  return "#" + names.get(value);
}
/** The same drawing keeps its key between renders; another component, or another `icon` given to it, gets a new one. */
function iconKey(node: ReactNode): string {
  if (!isValidElement<{ icon?: unknown }>(node)) return typeof node === "object" ? "node" : String(node);
  return [node.key, nameOf(node.type), nameOf(node.props.icon)].join("/");
}

/** Glides the outer element to the height of the inner one whenever a render changes it. Resizes pass through as they are. */
function useHeightGlide() {
  const frame = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const rest = useRef<number | null>(null);
  const glide = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const box = frame.current, inner = flow.current;
    if (!box || !inner) return;
    const to = inner.offsetHeight, before = rest.current;
    if (before === to) return;
    const from = glide.current?.playState === "running" ? box.offsetHeight : before;
    rest.current = to;
    glide.current?.cancel();
    if (from === null || !box.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    glide.current = box.animate(
      [{ height: from + "px", overflow: "clip" }, { height: to + "px", overflow: "clip" }],
      { duration: 280, easing: "cubic-bezier(.22, 1, .36, 1)" }
    );
  });
  useEffect(() => {
    const inner = flow.current;
    if (!inner || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => { rest.current = inner.offsetHeight; });
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);
  return { frame, flow };
}

/** Crossfades with its predecessor. The one leaving is hidden from screen readers at once. */
function Swap({ icon = false, children }: { icon?: boolean; children: ReactNode }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  const away = { opacity: 0, filter: reduced ? "blur(0px)" : "blur(2px)", scale: icon && !reduced ? .85 : 1 };
  return (
    <motion.span className={css.swap} aria-hidden={present ? undefined : true} initial={away}
      animate={{ opacity: 1, filter: "blur(0px)", scale: 1, transitionEnd: { filter: "none" } }}
      exit={{ ...away, transition: { duration: reduced ? 0 : .12 } }}
      transition={{ duration: reduced ? 0 : .22, ease: [.16, 1, .3, 1] }}>
      {children}
    </motion.span>
  );
}

/** Give one panel new props instead of mounting another, and its icon, copy and height move to the new state. */
export function StatePanel({
  icon, tone = "neutral", title, description, actions, size = "md", live = "polite", label, className
}: StatePanelProps) {
  const glyph = icon === undefined
    ? <HugeiconsIcon icon={glyphs[tone]} size={20} strokeWidth={1.6} aria-hidden />
    : icon;
  const { frame, flow } = useHeightGlide();
  return (
    <div className={[css.panel, css[tone], css[size], className].filter(Boolean).join(" ")}
      role={label ? "region" : undefined} aria-label={label}>
      <div ref={frame} className={css.frame}>
        <div ref={flow} className={css.flow}>
          {glyph != null && glyph !== false && (
            <div className={css.tile} aria-hidden="true">
              <AnimatePresence mode="popLayout" initial={false}><Swap key={iconKey(glyph)} icon>{glyph}</Swap></AnimatePresence>
            </div>
          )}
          <div className={css.copy} role={roles[live]}>
            <h3 className={css.title}>
              <AnimatePresence mode="popLayout" initial={false}><Swap key={title}>{title}</Swap></AnimatePresence>
            </h3>
            {description && (
              <div className={css.description}>
                {plain(description) === null ? description : (
                  <AnimatePresence mode="popLayout" initial={false}><Swap key={plain(description)}>{description}</Swap></AnimatePresence>
                )}
              </div>
            )}
          </div>
          {actions && <div className={css.actions}>{actions}</div>}
        </div>
      </div>
    </div>
  );
}

export default StatePanel;
