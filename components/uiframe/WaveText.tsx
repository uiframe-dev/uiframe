/* UIFrame. MIT licence. */
"use client";

import {
  useCallback, useEffect, useImperativeHandle, useRef, type CSSProperties, type PointerEvent, type Ref
} from "react";
import { animate, frame, motionValue, type MotionValue } from "motion/react";
import { cx, VisuallyHidden } from "./core";
import css from "./WaveText.module.css";

export type WaveTextVariant = "wave" | "bounce" | "scatter";
export type WaveTextHandle = {
  /** Sends a wave outward from a letter; 0, the first letter, by default. */
  play: (from?: number) => void;
};
export type WaveTextProps = {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "span" | "div";
  /** wave rises and settles, bounce hops and lands with a squash, scatter knocks letters loose and pulls them home. */
  variant?: WaveTextVariant;
  /** both sweeps once when seen and ripples under the pointer. manual only answers play(). */
  trigger?: "hover" | "in-view" | "both" | "manual";
  /** Height a letter reaches, as a share of the font size. */
  amplitude?: number;
  /** Seconds between neighbouring letters. */
  stagger?: number;
  /** Colour at the top of the travel. "currentColor" keeps one colour. */
  tint?: string;
  ref?: Ref<WaveTextHandle>;
  className?: string;
};

type Axis = "x" | "y" | "turn" | "squash";
type Body = Record<Axis, MotionValue<number>> & { paint: () => void; hopping: boolean };

const STIFF = 480;
/** Critically damped: a letter comes home once and never swings past it. */
const spring = { type: "spring", stiffness: STIFF, damping: 2 * Math.sqrt(STIFF), restDelta: .001, restSpeed: .01 } as const;
/** Launch speed that makes such a spring peak at a distance of 1. */
const LAUNCH = Math.E * Math.sqrt(STIFF);
const RISE = [.33, 1, .68, 1] as const, FALL = [.32, 0, .67, 0] as const;

/** A stable value between -1 and 1 for each number, so scatter looks loose but repeats exactly. */
const jitter = (seed: number) => {
  const wave = Math.sin(seed * 91.7 + 13.1) * 9301;
  return (wave - Math.floor(wave)) * 2 - 1;
};

/** Letters as people see them: a joined emoji or an accented letter is one, never split into its code points. */
const letters = typeof Intl !== "undefined" && "Segmenter" in Intl
  ? (cut => (text: string) => Array.from(cut.segment(text), part => part.segment))(new Intl.Segmenter(undefined, { granularity: "grapheme" }))
  : (text: string) => Array.from(text);

/** Text whose letters ride a wave, each on its own spring. For headings and short labels, up to about 40 letters. */
export function WaveText({
  text, as: Tag = "span", variant = "wave", trigger = "both", amplitude = .3, stagger = .032, tint, ref, className
}: WaveTextProps) {
  const root = useRef<HTMLElement>(null);
  const bodies = useRef<Body[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const over = useRef(-1);
  const round = useRef(0);

  // One set of motion values per letter, painted straight to the element so React never renders during a wave.
  useEffect(() => {
    const nodes = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-letter] > span") ?? []);
    const reach = Math.max(.05, amplitude);
    const made = nodes.map(node => {
      const x = motionValue(0), y = motionValue(0), turn = motionValue(0), squash = motionValue(0);
      const paint = () => {
        const s = squash.get(), far = Math.min(1, Math.hypot(x.get(), y.get()) / reach);
        node.style.transform = `translate(${x.get().toFixed(4)}em, ${y.get().toFixed(4)}em) rotate(${turn.get().toFixed(2)}deg) scale(${(1 + s * .6).toFixed(4)}, ${(1 - s).toFixed(4)})`;
        node.style.setProperty("--far", (far * 100).toFixed(1) + "%");
      };
      for (const value of [x, y, turn, squash]) value.on("change", () => frame.render(paint));
      return { x, y, turn, squash, paint, hopping: false };
    });
    const pending = timers.current;
    bodies.current = made;
    return () => {
      pending.forEach(clearTimeout);
      pending.clear();
      made.forEach((body, index) => {
        for (const value of [body.x, body.y, body.turn, body.squash]) value.destroy();
        nodes[index].style.transform = "";
        nodes[index].style.removeProperty("--far");
      });
      bodies.current = [];
    };
  }, [text, variant, amplitude]);

  const kick = useCallback((index: number, strength: number, heading: number) => {
    const body = bodies.current[index];
    if (!body) return;
    const speed = amplitude * strength * LAUNCH;
    // The kick sets the speed rather than adding to it, so a lingering pointer cannot pump a letter higher and higher.
    if (variant === "wave") {
      animate(body.y, 0, { ...spring, velocity: Math.min(body.y.getVelocity(), -speed) });
      animate(body.turn, 0, { ...spring, velocity: heading * 6 * strength * LAUNCH });
    } else if (variant === "scatter") {
      const seed = index + (round.current % 7) * 31;
      const angle = jitter(seed) * 1.35;
      animate(body.x, 0, { ...spring, velocity: Math.sin(angle) * speed * 1.3 });
      animate(body.y, 0, { ...spring, velocity: -Math.cos(angle) * speed * 1.3 });
      animate(body.turn, 0, { ...spring, velocity: jitter(seed + 3.7) * 22 * strength * LAUNCH });
    } else if (!body.hopping) {
      body.hopping = true;
      const top = -amplitude * 1.3 * strength;
      const time = .34 + .3 * Math.sqrt(strength);
      animate(body.y, [0, top, 0, top * .16, 0], {
        duration: time, times: [0, .32, .64, .82, 1], ease: [RISE, FALL, RISE, FALL], onComplete: () => { body.hopping = false; }
      });
      animate(body.squash, [0, -.1, 0, -.08, .16 * strength, 0, 0], {
        duration: time, times: [0, .1, .32, .6, .68, .86, 1], ease: "easeOut"
      });
    }
  }, [variant, amplitude]);

  const ripple = useCallback((from: number, reach: number, loss: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    round.current++;
    bodies.current.forEach((_, index) => {
      const away = Math.abs(index - from);
      if (away > reach) return;
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        kick(index, Math.max(.3, 1 - away * loss), Math.sign(index - from));
      }, away * stagger * 1000);
      timers.current.add(timer);
    });
  }, [kick, stagger]);

  const play = useCallback((from = 0) => {
    ripple(Math.max(0, Math.min(bodies.current.length - 1, from)), Infinity, 0);
  }, [ripple]);
  useImperativeHandle(ref, () => ({ play }), [play]);

  const sweeps = trigger === "in-view" || trigger === "both";
  const latest = useRef(play);
  latest.current = play;
  useEffect(() => {
    if (!sweeps || !root.current || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      latest.current();
    }, { threshold: .6 });
    watch.observe(root.current);
    return () => watch.disconnect();
  }, [sweeps, text]);

  function move(event: PointerEvent<HTMLElement>) {
    // A finger keeps its first letter as the event target for the whole drag, so look up what is under it now.
    const under = event.pointerType === "touch" ? document.elementFromPoint(event.clientX, event.clientY) : event.target as Element;
    const target = under?.closest<HTMLElement>("[data-letter]");
    if (!target || !root.current?.contains(target)) return;
    const index = Number(target.dataset.letter), arriving = over.current < 0;
    if (index === over.current) return;
    over.current = index;
    // Arriving sends one ripple through the line; moving along pushes a short swell in front of the pointer.
    if (arriving) ripple(index, Infinity, .06);
    else ripple(index, 2, .36);
  }
  const hover = trigger === "hover" || trigger === "both";
  const leave = () => { over.current = -1; };

  let count = 0;
  return (
    <Tag ref={root as Ref<never>} className={cx(css.wave, className)}
      style={tint ? { "--tint": tint } as CSSProperties : undefined}
      data-hover={hover || undefined} onPointerDown={hover ? move : undefined} onPointerMove={hover ? move : undefined} onPointerLeave={hover ? leave : undefined}
      onPointerCancel={hover ? leave : undefined}>
      <VisuallyHidden className={css.plain}>{text}</VisuallyHidden>
      <span aria-hidden="true">
        {text.split(/(\s+)/).map((part, index) => !part.trim() ? part : (
          <span key={index} className={css.word}>
            {letters(part).map((char, spot) => (
              <span key={spot} data-letter={count++} className={css.home}><span className={css.letter}>{char}</span></span>
            ))}
          </span>
        ))}
      </span>
    </Tag>
  );
}

export default WaveText;
