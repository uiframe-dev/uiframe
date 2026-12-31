/* UIFrame. MIT licence. */
"use client";

import { useRef, useState } from "react";
import { cx, VisuallyHidden, useIsoLayoutEffect } from "./core";
import css from "./TextMorph.module.css";

export type TextMorphProps = {
  /** The label. Change it to morph. Keep it to one short line. */
  children: string;
  as?: "span" | "div" | "p" | "strong" | "h1" | "h2" | "h3" | "h4";
  /** Reads each new label to screen readers, politely. */
  announce?: boolean;
  className?: string;
  id?: string;
};

type Letter = { id: number; char: string };
type Label = { text: string; letters: Letter[]; next: number };

const GLIDE = { duration: 380, easing: "cubic-bezier(.22, 1, .36, 1)" };

/** Carries over the longest run of letters both labels have in the same order, so letters never cross on the way. */
function follow(label: Label, text: string): Label {
  const old = label.letters, chars = Array.from(text);
  const best = Array.from({ length: old.length + 1 }, () => new Array<number>(chars.length + 1).fill(0));
  for (let a = old.length - 1; a >= 0; a--) {
    for (let b = chars.length - 1; b >= 0; b--) {
      best[a][b] = old[a].char === chars[b] ? best[a + 1][b + 1] + 1 : Math.max(best[a + 1][b], best[a][b + 1]);
    }
  }
  let a = 0, next = label.next;
  const letters = chars.map((char, b) => {
    while (a < old.length && old[a].char !== char && best[a + 1][b] >= best[a][b + 1] && best[a + 1][b] > 0) a++;
    if (a < old.length && old[a].char === char) return old[a++];
    return { id: next++, char };
  });
  return { text, letters, next };
}

const contentWidth = (node: HTMLElement) => parseFloat(getComputedStyle(node).width);

/** Turns one short label into the next in place: shared letters glide, the rest trade places, the width follows. */
export function TextMorph({ children, as: Tag = "span", announce = false, className, id }: TextMorphProps) {
  const [label, setLabel] = useState<Label>(() => follow({ text: "", letters: [], next: 0 }, children));
  if (label.text !== children) setLabel(follow(label, children));

  const frame = useRef<HTMLSpanElement>(null);
  const track = useRef<HTMLSpanElement>(null);
  const leaving = useRef<HTMLSpanElement>(null);
  /** Where every letter rested, and how wide the label was, the last time nothing was changing. */
  const rest = useRef<{ width: number; letters: Map<number, { x: number; char: string; node: HTMLElement }> } | null>(null);
  const width = useRef<Animation | null>(null);

  useIsoLayoutEffect(() => {
    const box = frame.current, row = track.current, ghosts = leaving.current;
    if (!box || !row || !ghosts) return;
    const nodes = Array.from(row.children) as HTMLElement[];
    const measure = () => ({
      // Computed width, not the client rect: a pressed button around the label is scaled, its layout is not.
      width: contentWidth(row),
      letters: new Map(label.letters.map((letter, index) =>
        [letter.id, { x: nodes[index].offsetLeft, char: letter.char, node: nodes[index] }]))
    });
    const before = rest.current;
    const running = width.current?.playState === "running";
    const now = measure();
    rest.current = now;

    if (before && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && typeof box.animate === "function") {
      const from = running ? contentWidth(box) : before.width;
      width.current?.cancel();
      if (Math.abs(from - now.width) > .5) {
        box.dataset.moving = "";
        const glide = width.current = box.animate([{ width: from + "px" }, { width: now.width + "px" }], GLIDE);
        glide.onfinish = () => { delete box.dataset.moving; };
      } else delete box.dataset.moving;

      let fresh = 0;
      now.letters.forEach(({ x, node }, key) => {
        const old = before.letters.get(key);
        if (!old) {
          node.animate(
            [{ opacity: 0, filter: "blur(3px)", transform: "translateY(.1em)" }, { opacity: 1, filter: "blur(0)", transform: "none" }],
            { duration: 280, delay: 30 + Math.min(fresh++, 8) * 14, easing: GLIDE.easing, fill: "backwards" }
          );
          return;
        }
        // Mid-flight letters continue from where they are, not from where they were heading.
        const drift = new DOMMatrix(getComputedStyle(node).transform).m41;
        const shift = old.x + drift - x;
        if (Math.abs(shift) < .5) return;
        node.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }], GLIDE);
      });

      before.letters.forEach(({ x, char }, key) => {
        if (now.letters.has(key)) return;
        const ghost = document.createElement("span");
        ghost.className = css.ghost;
        ghost.textContent = char;
        ghost.style.left = x + "px";
        ghosts.append(ghost);
        const fade = ghost.animate(
          [{ opacity: 1, filter: "blur(0)" }, { opacity: 0, filter: "blur(3px)", transform: "translateY(-.08em)" }],
          { duration: 140, easing: "ease-out", fill: "forwards" }
        );
        fade.onfinish = () => ghost.remove();
      });
    }

    // Late fonts and resizes change the resting places without being a new label: take note, do not animate.
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => { rest.current = measure(); });
    watch.observe(row);
    return () => watch.disconnect();
  }, [label]);

  return (
    <Tag id={id} className={cx(css.morph, className)}>
      <VisuallyHidden className={css.plain} aria-live={announce ? "polite" : undefined}>{children}</VisuallyHidden>
      <span ref={frame} className={css.frame} aria-hidden="true">
        <span ref={track} className={css.track}>
          {label.letters.map(letter => <span key={letter.id} className={css.letter}>{letter.char}</span>)}
        </span>
        <span ref={leaving} className={css.leaving} />
      </span>
    </Tag>
  );
}

export default TextMorph;
