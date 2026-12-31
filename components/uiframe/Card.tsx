/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useLayoutEffect, useRef, type HTMLAttributes, type ReactNode, type RefObject
} from "react";
import { AnimatePresence, animate, motion, usePresence } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Portal, cx, glyph, springs, useControllable, useDismiss, useFocusTrap, useScrollLock, useReducedMotion } from "./core";
import css from "./Card.module.css";

export type CardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title: string;
  description?: ReactNode;
  /** Image or drawing at the top. Give images an alt text, or an empty one when they only decorate. */
  media?: ReactNode;
  /** Small picture before the byline, such as the owner. */
  avatar?: ReactNode;
  meta?: ReactNode;
  /** Short line under the byline, such as "Updated 2 hours ago". Changes are announced politely. */
  status?: string;
  /** Control at the end of the footer. It stays separate from the card's own press. */
  action?: ReactNode;
  /** Content of the quick look. With it the whole card opens into a larger panel. */
  details?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Extra content between the description and the footer. */
  children?: ReactNode;
};

type LookProps = Pick<CardProps, "title" | "description" | "media" | "avatar" | "meta" | "status" | "details"> & {
  card: RefObject<HTMLElement | null>;
  onClose: () => void;
};

/** The quick look. The panel starts on the card's exact box, grows to its own, and returns the same way. */
function QuickLook({ card, onClose, title, description, media, avatar, meta, status, details }: LookProps) {
  const calm = !!useReducedMotion();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [present, remove] = usePresence();
  useScrollLock(present);
  useFocusTrap(panel, present);
  useDismiss(present, onClose, [panel]);

  useLayoutEffect(() => {
    const node = panel.current, home = card.current;
    if (!node) return;
    if (calm || !home) {
      if (present) return;
      const fade = animate(node, { opacity: 0 }, { duration: calm ? 0 : .14 });
      fade.then(() => remove());
      return () => fade.stop();
    }
    const from = home.getBoundingClientRect();
    if (present) {
      const now = node.getBoundingClientRect();
      const start = node.dataset.placed ? now : from;
      node.dataset.placed = "true";
      node.style.cssText = "";
      const end = node.getBoundingClientRect();
      home.style.opacity = "0";
      const grow = animate(node, {
        top: [start.top, end.top], left: [start.left, end.left], width: [start.width, end.width], height: [start.height, end.height]
      }, springs.settle);
      // Settled, the panel goes back to its stylesheet, so it follows the window and its own content again.
      grow.then(() => { if (node.dataset.leaving !== "true") node.style.cssText = ""; });
      return () => grow.stop();
    }
    node.dataset.leaving = "true";
    const now = node.getBoundingClientRect();
    const shrink = animate(node, {
      top: [now.top, from.top], left: [now.left, from.left], width: [now.width, from.width], height: [now.height, from.height]
    }, { ...springs.move, restDelta: .5 });
    shrink.then(() => { home.style.opacity = ""; remove(); });
    return () => { shrink.stop(); home.style.opacity = ""; };
  }, [present]);

  return (
    <div className={css.layer} data-leaving={!present || undefined}>
      <motion.div className={css.scrim} initial={{ opacity: 0 }} animate={{ opacity: present ? 1 : 0 }} transition={{ duration: calm ? 0 : .22 }} />
      <div ref={panel} className={css.panel} role="dialog" aria-modal={present || undefined} aria-labelledby={id + "title"} aria-describedby={description ? id + "about" : undefined} tabIndex={-1}>
        <div className={css.scroll}>
          {media && <div className={css.media}><div className={css.zoom}>{media}</div></div>}
          <div className={css.content}>
            <h2 className={css.title} id={id + "title"}>{title}</h2>
            {description && <div className={css.description} id={id + "about"}>{description}</div>}
            {(meta || status || avatar) && (
              <div className={css.footer}><Byline avatar={avatar} meta={meta} status={status} /></div>
            )}
            <motion.div className={css.details} initial={{ opacity: 0 }} animate={{ opacity: present ? 1 : 0 }}
              transition={{ duration: calm ? 0 : present ? .24 : .08, delay: present && !calm ? .12 : 0 }}>{details}</motion.div>
          </div>
        </div>
        <button type="button" className={css.close} aria-label="Close" onClick={onClose}>
          <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
        </button>
      </div>
    </div>
  );
}

function Byline({ avatar, meta, status, live = false }: Pick<CardProps, "avatar" | "meta" | "status"> & { live?: boolean }) {
  const calm = !!useReducedMotion();
  return (
    <div className={css.byline}>
      {avatar && <span className={css.avatar}>{avatar}</span>}
      <div className={css.lines}>
        {meta && <div className={css.meta}>{meta}</div>}
        {status && (
          <div className={css.status} role={live ? "status" : undefined}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={status} title={status} initial={{ opacity: 0, y: calm ? 0 : 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: calm ? 0 : -8 }} transition={{ duration: calm ? 0 : .2, ease: [.22, 1, .36, 1] }}>{status}</motion.span>
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

export function Card({
  title, description, media, avatar, meta, status, action, details, open, defaultOpen = false, onOpenChange,
  children, className, ...rest
}: CardProps) {
  const root = useRef<HTMLElement>(null);
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  useEffect(() => () => { if (root.current) root.current.style.opacity = ""; }, []);
  return (
    <article {...rest} ref={root} className={cx(css.card, className)} data-opens={details ? "" : undefined}>
      {media && <div className={css.media}><div className={css.zoom}>{media}</div></div>}
      <div className={css.content}>
        <h3 className={css.title}>
          {details
            ? <button type="button" className={css.trigger} aria-haspopup="dialog" aria-expanded={shown} onClick={() => setShown(true)}>{title}</button>
            : title}
        </h3>
        {description && <div className={css.description}>{description}</div>}
        {children && <div className={css.extra}>{children}</div>}
        {(avatar || meta || status || action) && (
          <div className={css.footer}>
            <Byline avatar={avatar} meta={meta} status={status} live />
            {action && <div className={css.action}>{action}</div>}
          </div>
        )}
      </div>
      {details && (
        <Portal>
          <AnimatePresence>
            {shown && <QuickLook key="look" card={root} onClose={() => setShown(false)} {...{ title, description, media, avatar, meta, status, details }} />}
          </AnimatePresence>
        </Portal>
      )}
    </article>
  );
}

export default Card;
