/* UIFrame. MIT licence. */
"use client";

import { useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cx, VisuallyHidden, useIsoLayoutEffect } from "./core";
import css from "./InViewTitle.module.css";

export type InViewTitleVariant = "blur" | "word" | "line" | "tracking" | "wipe";
export type InViewTitleProps = {
  text: string;
  /** blur suits most titles; word and line rise from behind an edge; tracking opens the spacing; wipe uncovers from the left. */
  variant?: InViewTitleVariant;
  as?: "h1" | "h2" | "h3" | "h4";
  /** Line breaks for the line variant. Without them the title rises as one block. */
  lines?: readonly string[];
  /** False plays the reveal again every time the title comes back into view. */
  once?: boolean;
  className?: string;
  id?: string;
};

/** plain: no effect, the text is simply there. waiting: hidden until seen. shown: revealed. */
type Phase = "plain" | "waiting" | "shown";

const still = () => () => {};
const SPREAD = .3;
const at = (vars: Record<string, string | number>) => vars as CSSProperties;

/** A section title that reveals itself the first time it is scrolled into view. Server HTML always contains the visible
 *  title: it is only hidden once a script is there to reveal it, and only while it is still off screen. */
export function InViewTitle({
  text, variant = "blur", as: Tag = "h2", lines, once = true, className, id
}: InViewTitleProps) {
  const title = useRef<HTMLHeadingElement>(null);
  const [phase, setPhase] = useState<Phase>("plain");
  const hydrating = useSyncExternalStore(still, () => false, () => true);
  const [fromServer] = useState(hydrating);

  useIsoLayoutEffect(() => {
    const node = title.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = node.getBoundingClientRect();
    const past = box.bottom < 0;
    const seen = fromServer && box.top < window.innerHeight;
    // Already read, or already on screen from the server: hiding it now would only make it blink.
    if (once && (past || seen)) return;
    setPhase(seen ? "shown" : "waiting");
    const watch = new IntersectionObserver(([entry]) => {
      const enough = entry.intersectionRatio >= .45 || entry.intersectionRect.height > window.innerHeight * .4;
      if (enough || (once && !entry.isIntersecting && entry.boundingClientRect.bottom < 0)) {
        setPhase("shown");
        if (once) watch.disconnect();
      } else if (!once && !entry.isIntersecting) setPhase("waiting");
    }, { threshold: [0, .45] });
    watch.observe(node);
    return () => watch.disconnect();
  }, [once, fromServer]);

  const words = text.split(/\s+/).filter(Boolean);
  const rows = lines?.length ? lines : [text];
  const count = variant === "line" ? rows.length : words.length;
  const step = Math.min(.05, SPREAD / Math.max(count - 1, 1));
  const wait = (index: number) => (index * step).toFixed(3) + "s";

  function content() {
    if (variant === "wipe") return <span className={css.wipe}>{text}</span>;
    if (variant === "line") return rows.map((row, index) => (
      <span key={index} className={css.row}><span className={css.riser} style={at({ "--wait": wait(index) })}>{row}</span></span>
    ));
    return words.map((word, index) => {
      const style = at({ "--wait": wait(index) });
      const letters = variant === "tracking" ? Array.from(word) : [];
      return [
        index > 0 && " ",
        variant === "word"
          ? <span key={index} className={css.slot}><span className={css.riser} style={style}>{word}</span></span>
          : <span key={index} className={css.soft} style={style}>
              {variant === "blur" ? word : letters.map((letter, place) => (
                <span key={place} className={css.letter} style={at({ "--pull": (letters.length - 1) / 2 - place })}>{letter}</span>
              ))}
            </span>
      ];
    });
  }

  return (
    <Tag ref={title} id={id} className={cx(css.title, css[variant], className)} data-phase={phase}>
      <VisuallyHidden className={css.plain}>{text}</VisuallyHidden>
      <span aria-hidden="true">{content()}</span>
    </Tag>
  );
}

export default InViewTitle;
