/* UIFrame. MIT licence. */
"use client";

import { useLayoutEffect, useRef, useState, type HTMLAttributes } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserIcon } from "@hugeicons/core-free-icons";
import { AnimatePresence, motion } from "motion/react";
import { cx, glyph, springs, useReducedMotion } from "./core";
import { StatusDot, type StatusDotStatus } from "./StatusDot";
import css from "./Avatar.module.css";

export type AvatarSize = "sm" | "md" | "lg" | "xl";
export type AvatarTone = "neutral" | "blue" | "green" | "amber" | "red";
export type AvatarStatus = Exclude<StatusDotStatus, "degraded">;

export type AvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, "children"> & {
  /** Full name: the accessible name, and the source of the initials. Leave it empty for someone unknown. */
  name?: string;
  src?: string;
  size?: AvatarSize;
  /** Circle for people, square for accounts and teams. */
  shape?: "circle" | "square";
  /** Soft fill behind the initials. */
  tone?: AvatarTone;
  status?: AvatarStatus;
  /** Hides the avatar from assistive tech. Use it when the name is written right next to it. */
  decorative?: boolean;
};

/** First letters of the first and last word, by code point, so accented and non-Latin names work. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map(word => Array.from(word)[0].toUpperCase()).join("");
}

/** The photo over its stand-in. The stand-in shows until the photo has arrived, and stays if it never does. */
function Face({ src, name }: { src?: string; name: string }) {
  const image = useRef<HTMLImageElement>(null);
  const [photo, setPhoto] = useState<"unknown" | "waiting" | "ready" | "failed">(src ? "unknown" : "failed");
  // Settled before paint: a cached photo is simply there, only one still on its way fades in later.
  useLayoutEffect(() => {
    const node = image.current;
    if (node) setPhoto(!node.complete ? "waiting" : node.naturalWidth > 0 ? "ready" : "failed");
  }, []);
  const initials = initialsOf(name);
  return (
    <>
      {photo !== "ready" && (
        <span className={css.standin}>
          {initials || <HugeiconsIcon {...glyph} icon={UserIcon} className={css.glyph} />}
        </span>
      )}
      {src && photo !== "failed" && (
        <img
          ref={image} src={src} alt="" draggable={false} decoding="async" className={css.photo}
          data-waiting={photo === "waiting" || undefined}
          onLoad={() => setPhoto("ready")} onError={() => setPhoto("failed")}
        />
      )}
    </>
  );
}

export function Avatar({
  name = "", src, size = "md", shape = "circle", tone = "neutral", status, decorative = false, className, ...rest
}: AvatarProps) {
  const calm = !!useReducedMotion();
  const away = { opacity: 0, scale: calm ? 1 : .4 };
  const label = name.trim() || "Unknown person";
  return (
    <span
      {...rest}
      className={cx(css.avatar, css[size], css[shape], css[tone], className)}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": status ? `${label}, ${status}` : label })}
    >
      <span className={css.face} aria-hidden="true"><Face key={src ?? ""} src={src} name={name} /></span>
      <AnimatePresence initial={false}>
        {status && (
        <motion.span key="status" className={css.status} aria-hidden="true" initial={away} animate={{ opacity: 1, scale: 1 }}
          exit={{ ...away, transition: { duration: calm ? 0 : .14 } }} transition={calm ? { duration: 0 } : springs.snap}>
          <StatusDot status={status} size={size === "sm" ? "sm" : size === "md" ? "md" : "lg"} labelHidden pulse={false} />
        </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

export default Avatar;
