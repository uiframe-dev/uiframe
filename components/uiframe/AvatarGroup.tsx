/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Avatar, type AvatarSize, type AvatarStatus, type AvatarTone } from "./Avatar";
import { cx, Portal, springs, useAnchored, useDismiss, useReducedMotion } from "./core";
import css from "./AvatarGroup.module.css";

export type AvatarGroupMember = {
  name: string;
  /** Needed only when two members share a name. */
  id?: string;
  src?: string;
  tone?: AvatarTone;
  status?: AvatarStatus;
};

export type AvatarGroupProps = {
  /** Everyone, in display order. The group does the truncating, so the count stays right. */
  members: readonly AvatarGroupMember[];
  /** Avatars shown before the rest fold into the count. */
  max?: number;
  size?: Exclude<AvatarSize, "xl">;
  /** Accessible name, and the title of the full list. */
  label?: string;
  className?: string;
};

const keyOf = (member: AvatarGroupMember) => member.id ?? member.name;

export function AvatarGroup({ members, max = 4, size = "md", label = "Team members", className }: AvatarGroupProps) {
  const calm = !!useReducedMotion();
  const shown = members.slice(0, Math.max(0, max));
  const hidden = members.length - shown.length;

  const root = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const title = useId();
  const [wanted, setOpen] = useState(false);
  const open = wanted && hidden > 0;
  const place = useAnchored(more, panel, open, { align: "end", gap: 8 });
  const placed = place.style.visibility !== "hidden";
  useDismiss(open, reason => {
    setOpen(false);
    if (reason === "escape") more.current?.focus();
  }, [more, panel]);
  // A hidden element cannot take focus, so this waits until the list has its place.
  useEffect(() => { if (open && placed) panel.current?.focus({ preventScroll: true }); }, [open, placed]);

  // One name bubble serves the whole stack: it appears over the first avatar, then glides to the next.
  const [tip, setTip] = useState<{ name: string; x: number; glide: boolean } | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function point(event: PointerEvent<HTMLElement>, name: string) {
    if (event.pointerType !== "mouse" || !root.current) return;
    window.clearTimeout(timer.current);
    const box = event.currentTarget.getBoundingClientRect();
    const next = { name, x: box.left + box.width / 2 - root.current.getBoundingClientRect().left };
    if (tip) setTip({ ...next, glide: true });
    else timer.current = window.setTimeout(() => setTip({ ...next, glide: false }), 80);
  }
  function leave() {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTip(null), 90);
  }

  const slot = {
    className: css.slot,
    initial: calm ? { opacity: 0 } : { width: 0, opacity: 0, scale: .9 },
    animate: calm ? { opacity: 1 } : { width: "auto", opacity: 1, scale: 1 },
    exit: calm ? { opacity: 0 } : { width: 0, opacity: 0, scale: .9 },
    transition: calm ? { duration: 0 } : springs.move
  };

  return (
    <div ref={root} role="group" aria-label={label} className={cx(css.root, css[size], className)} onPointerLeave={leave}>
      <AnimatePresence initial={false}>
        {shown.map((member, index) => (
          <motion.span key={keyOf(member)} {...slot} style={{ zIndex: shown.length - index }} onPointerEnter={event => point(event, member.name)}>
            <Avatar className={css.avatar} name={member.name} src={member.src} tone={member.tone} status={member.status} size={size} />
          </motion.span>
        ))}
        {hidden > 0 && (
          <motion.span key="more" {...slot} onPointerEnter={leave}>
            <button
              ref={more} type="button" className={css.more} aria-haspopup="dialog" aria-expanded={open}
              aria-label={`${hidden} more, show all ${members.length} in ${label}`}
              onClick={() => setOpen(!open)}
            >
              <Count value={hidden} calm={calm} />
            </button>
          </motion.span>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {tip && (
          <motion.span
            className={css.tip} aria-hidden="true"
            initial={{ opacity: 0, x: tip.x }}
            animate={{ opacity: 1, x: tip.x }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: calm ? 0 : .12 }, x: calm || !tip.glide ? { duration: 0 } : springs.snap }}
          >
            <span className={css.bubble}>{tip.name}</span>
          </motion.span>
        )}
      </AnimatePresence>

      <Portal>
        <AnimatePresence>
          {open && (
            <motion.div
              ref={panel} role="dialog" aria-labelledby={title} tabIndex={-1} className={css.panel} style={place.style}
              initial={{ opacity: 0, scale: calm ? 1 : .97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: calm ? 0 : .1 } }}
              transition={calm ? { duration: 0 } : { ...springs.snap, opacity: { duration: .14 } }}
              onBlur={event => {
                const next = event.relatedTarget as Node | null;
                if (next && !event.currentTarget.contains(next) && next !== more.current) setOpen(false);
              }}
            >
              <p id={title} className={css.title}>{label}<span className={css.total}>{members.length}</span></p>
              <ul className={css.list} role="list">
                {members.map(member => (
                  <li key={keyOf(member)} className={css.person}>
                    <Avatar name={member.name} src={member.src} tone={member.tone} size="sm" decorative />
                    <span className={css.name}>{member.name}</span>
                    {member.status && <span className={css.status}>{member.status}</span>}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}

/** The number rolls the way it moved: up when it grows, down when it shrinks. */
function Count({ value, calm }: { value: number; calm: boolean }) {
  const [last, setLast] = useState({ value, way: 1 });
  if (last.value !== value) setLast({ value, way: value > last.value ? 1 : -1 });
  const roll = {
    from: (way: number) => ({ opacity: 0, y: calm ? 0 : 7 * way }),
    here: { opacity: 1, y: 0 },
    gone: (way: number) => ({ opacity: 0, y: calm ? 0 : -7 * way })
  };
  return (
    <span className={css.count} aria-hidden="true">
      <AnimatePresence initial={false} mode="popLayout" custom={last.way}>
        <motion.span
          key={value} custom={last.way} variants={roll} initial="from" animate="here" exit="gone"
          transition={{ duration: calm ? 0 : .18, ease: [.16, 1, .3, 1] }}
        >+{value}</motion.span>
      </AnimatePresence>
    </span>
  );
}

export default AvatarGroup;
