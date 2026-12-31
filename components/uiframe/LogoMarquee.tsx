/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "./Button";
import { cx, glyph, useControllable } from "./core";
import css from "./LogoMarquee.module.css";

export type LogoMarqueeBrand = {
  /** Read by assistive tech, and drawn as the wordmark when there is no `logo`. */
  name: string;
  /** A small symbol drawn before the name. */
  mark?: ReactNode;
  /** A complete logo that replaces the symbol and the name. Draw it in currentColor. */
  logo?: ReactNode;
  href?: string;
};

export type LogoMarqueeProps = {
  title?: ReactNode;
  description?: ReactNode;
  brands: readonly LogoMarqueeBrand[];
  /** Accessible name of the logo list. */
  label?: string;
  /** Pixels per second. */
  speed?: number;
  direction?: "left" | "right";
  paused?: boolean;
  defaultPaused?: boolean;
  onPausedChange?: (paused: boolean) => void;
  /** No edge, radius or background, for use inside another surface. */
  flush?: boolean;
  className?: string;
};

function Brand({ brand }: { brand: LogoMarqueeBrand }) {
  const drawing = brand.logo
    ? <span className={css.logo} role="img" aria-label={brand.name}>{brand.logo}</span>
    : <>{brand.mark && <span className={css.mark} aria-hidden="true">{brand.mark}</span>}<span>{brand.name}</span></>;
  return brand.href
    ? <a className={css.brand} href={brand.href}>{drawing}</a>
    : <span className={css.brand}>{drawing}</span>;
}

/** A row of logos that drifts sideways. It holds still under the pointer, while a logo has keyboard focus,
 *  when paused, and always when the visitor prefers reduced motion. */
export function LogoMarquee({
  title = "Works with your tools", description, brands, label = "Logos", speed = 40, direction = "left",
  paused, defaultPaused = false, onPausedChange, flush = false, className
}: LogoMarqueeProps) {
  const id = useId();
  const [still, setStill] = useControllable(paused, defaultPaused, onPausedChange);
  const [held, setHeld] = useState(false);
  const [size, setSize] = useState({ set: 1200, copies: 2 });
  const view = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // One set travels past, then the loop restarts. There must always be enough copies to cover the view meanwhile.
  useEffect(() => {
    const frame = view.current, first = list.current;
    if (!frame || !first) return;
    const measure = () => {
      const set = first.offsetWidth;
      if (!set) return;
      const copies = Math.ceil(frame.clientWidth / set) + 1;
      setSize(old => old.set === set && old.copies === copies ? old : { set, copies });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(frame);
    watch.observe(first);
    return () => watch.disconnect();
  }, []);

  // Keyboard focus parks the row at its start, so the focused logo can be scrolled into view.
  function focus(event: FocusEvent<HTMLDivElement>) {
    if (!event.target.matches(":focus-visible")) return;
    setHeld(true);
    const item = event.target.closest("li"), frame = view.current;
    if (item && frame) requestAnimationFrame(() => { frame.scrollLeft = item.offsetLeft - 24; });
  }
  function blur(event: FocusEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    event.currentTarget.scrollLeft = 0;
    setHeld(false);
  }

  const motionStyle = {
    "--shift": `${-size.set}px`, "--loop": `${size.set / Math.max(speed, 1)}s`,
    animationDirection: direction === "right" ? "reverse" : undefined
  } as CSSProperties;

  return (
    <section className={cx(css.root, flush && css.flush, className)} aria-labelledby={title ? id : undefined} aria-label={title ? undefined : label}>
      {(title || description) && (
        <header className={css.head}>
          {title && <h2 id={id}>{title}</h2>}
          {description && <p>{description}</p>}
        </header>
      )}
      <div ref={view} className={css.view} data-held={held || undefined} data-paused={still || undefined} onFocus={focus} onBlur={blur}>
        <div className={css.track} style={motionStyle}>
          {Array.from({ length: size.copies }, (_, copy) => (
            <ul key={copy} ref={copy === 0 ? list : undefined} className={css.set}
              aria-label={copy === 0 ? label : undefined} aria-hidden={copy > 0 || undefined} inert={copy > 0}>
              {brands.map(brand => <li key={brand.name}><Brand brand={brand} /></li>)}
            </ul>
          ))}
        </div>
      </div>
      <div className={css.foot}>
        <Button variant="ghost" size="sm" aria-label={still ? "Play logo motion" : "Pause logo motion"} onClick={() => setStill(!still)}>
          <HugeiconsIcon icon={still ? PlayIcon : PauseIcon} {...glyph} />{still ? "Play" : "Pause"}
        </Button>
      </div>
    </section>
  );
}

export default LogoMarquee;
