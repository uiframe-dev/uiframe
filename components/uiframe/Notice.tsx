/* UIFrame. MIT licence. */
"use client";

import {
  Fragment, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type ReactNode
} from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon, AlertCircleIcon, Cancel01Icon, CheckmarkCircle02Icon, InformationCircleIcon
} from "@hugeicons/core-free-icons";
import { cx, tabStops, useFirstHtml, useReducedMotion } from "./core";
import css from "./Notice.module.css";

export type NoticeTone = "info" | "success" | "warning" | "danger";
export type NoticeProps = Omit<
  ComponentPropsWithRef<"div">,
  "title" | "children" | "role" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
> & {
  tone?: NoticeTone;
  /** Replaces the tone's own icon, for example a clock for a wait. Draw it at 18px. */
  icon?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  /** Shows or hides the notice, collapsing it on the way out. Leave it out when an AnimatePresence around the notice does that. */
  open?: boolean;
  /** The notice keeps its own open state: its dismiss button collapses it, then `onDismiss` tells you. */
  defaultOpen?: boolean;
  onDismiss?: () => void;
  /** Defaults to "alert" for danger and "status" for every other tone. */
  role?: "status" | "alert";
  className?: string;
};

const glyphs = {
  info: InformationCircleIcon, success: CheckmarkCircle02Icon, warning: Alert02Icon, danger: AlertCircleIcon
};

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
  const away = { opacity: 0, filter: reduced ? "blur(0px)" : "blur(2px)", scale: icon && !reduced ? .8 : 1 };
  return (
    <motion.span className={css.swap} aria-hidden={present ? undefined : true} initial={away}
      animate={{ opacity: 1, filter: "blur(0px)", scale: 1, transitionEnd: { filter: "none" } }}
      exit={{ ...away, transition: { duration: reduced ? 0 : .12 } }}
      transition={{ duration: reduced ? 0 : .22, ease: [.16, 1, .3, 1] }}>
      {children}
    </motion.span>
  );
}

function Copy({ children }: { children: ReactNode }) {
  const text = plain(children);
  return text === null ? children
    : <AnimatePresence mode="popLayout" initial={false}><Swap key={text}>{children}</Swap></AnimatePresence>;
}

/** The control Tab would reach next once `node` is gone. It stays inside the dialog that holds `node`. */
function controlAfter(node: HTMLElement): HTMLElement | undefined {
  const stops = tabStops(node.closest<HTMLElement>("dialog, [aria-modal='true']") ?? document.body).filter(stop => !node.contains(stop));
  return stops.find(stop => node.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING) ?? stops.at(-1);
}
/** Hands the focus on when `node` leaves with it. After a tap it skips fields, which would open the phone's keyboard. */
function handOn(node: HTMLElement | null) {
  const now = document.activeElement;
  if (!node?.contains(now)) return;
  const next = controlAfter(node), typed = now!.matches(":focus-visible");
  if (next && (typed || !next.matches("input, select, textarea, [contenteditable]"))) next.focus({ preventScroll: !typed });
}

function Banner({
  tone = "info", icon, title, children, actions, onDismiss,
  role = tone === "danger" ? "alert" : "status", className, open: _open, defaultOpen: _defaultOpen, ...rest
}: NoticeProps) {
  const reduced = useReducedMotion();
  const first = useFirstHtml();
  const uid = useId();
  const { frame, flow } = useHeightGlide();
  const present = useIsPresent();
  const message = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), held = useRef<Element | null>(null);
  useEffect(() => { if (!present) handOn(card.current); }, [present]);
  // An action that leaves while the notice stays (Try again, then Saving) hands the focus to the message that replaced it.
  useEffect(() => {
    if (!held.current || held.current.isConnected) return;
    held.current = null;
    if (document.activeElement === document.body) message.current?.focus({ preventScroll: true });
  });
  const closed = { height: 0, opacity: 0 };
  return (
    <motion.div {...rest} className={cx(css.reveal, className)}
      initial={first ? false : closed} animate={{ height: "auto", opacity: 1 }} exit={closed}
      transition={{ duration: reduced ? 0 : .28, ease: [.22, 1, .36, 1] }}>
      <div ref={card} className={cx(css.notice, css[tone])} onFocus={event => { held.current = event.target; }} onBlur={() => { held.current = null; }}>
        <span className={css.icon} aria-hidden="true">
          <AnimatePresence mode="popLayout" initial={false}>
            <Swap key={icon ? "own" : tone} icon>{icon ?? <HugeiconsIcon icon={glyphs[tone]} size={18} strokeWidth={1.6} aria-hidden />}</Swap>
          </AnimatePresence>
        </span>
        <div ref={frame} className={css.main}>
          <div ref={flow} className={css.flow}>
            <div ref={message} role={role} className={css.message} tabIndex={-1}>
              <div id={`${uid}-title`} className={css.title}><Copy>{title}</Copy></div>
              {children && <div className={css.body}><Copy>{children}</Copy></div>}
            </div>
            {actions && <div className={css.actions}>{actions}</div>}
          </div>
        </div>
        {onDismiss && (
          <button type="button" id={`${uid}-dismiss`} className={css.dismiss} aria-label="Dismiss"
            aria-labelledby={`${uid}-dismiss ${uid}-title`} onClick={onDismiss}>
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.6} aria-hidden />
          </button>
        )}
      </div>
    </motion.div>
  );
}

/** Opens on mount. Closes the same way through `open`, `defaultOpen`, or an AnimatePresence around it. */
export function Notice(props: NoticeProps) {
  const { open, defaultOpen, onDismiss } = props;
  const [own, setOwn] = useState(defaultOpen ?? true);
  // Without either prop the notice stays a direct child of the caller's AnimatePresence, which runs its exit.
  if (open === undefined && defaultOpen === undefined) return <Banner {...props} />;
  const controlled = open !== undefined;
  return (
    <AnimatePresence initial={false} onExitComplete={controlled ? undefined : onDismiss}>
      {(controlled ? open : own) && <Banner key="notice" {...props} onDismiss={controlled ? onDismiss : () => setOwn(false)} />}
    </AnimatePresence>
  );
}

export default Notice;
