/* UIFrame. MIT licence. */
"use client";

import { Children, isValidElement, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { useInView } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon, PauseIcon, PlayIcon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { cx, glyph, useControllable, useMediaQuery, VisuallyHidden, useIsoLayoutEffect } from "./core";
import css from "./Carousel.module.css";

export type CarouselProps = {
  /** Accessible name of the carousel. */
  label: string;
  /** One child per slide. */
  children: ReactNode;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  /** Width of one slide as a CSS length. `cqi` units measure the carousel itself. */
  slideSize?: string;
  /** Names a slide for assistive technology. The default is "2 of 5". */
  slideLabel?: (index: number, count: number) => string;
  /** Milliseconds per slide. Adds a play and pause button; people start the rotation themselves. */
  interval?: number;
  className?: string;
};

export function Carousel({
  label, children, index, defaultIndex = 0, onIndexChange, slideSize = "min(80cqi, 340px)",
  slideLabel = (at, count) => `${at + 1} of ${count}`, interval, className
}: CarouselProps) {
  const uid = useId();
  const slides = Children.toArray(children);
  const count = slides.length;
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const root = useRef<HTMLElement>(null);
  const visible = useInView(root, { amount: .4 });
  const track = useRef<HTMLUListElement>(null);
  const [value, setValue] = useControllable(index, defaultIndex, onIndexChange);
  const active = Math.max(0, Math.min(count - 1, value));
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  const [dragging, setDragging] = useState(false);
  // Where a scroll we started is heading. Slides passed on the way are not reported as active.
  const target = useRef<number | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ x: number; left: number; moved: boolean; last: number; time: number; speed: number } | null>(null);
  const swallow = useRef(false);
  const mounted = useRef(false);
  useEffect(() => () => clearTimeout(settle.current), []);

  const offsetOf = (at: number) => {
    const box = track.current!, slide = box.children[at] as HTMLElement;
    return slide.offsetLeft + slide.offsetWidth / 2 - box.clientWidth / 2;
  };
  function nearest(left: number) {
    let best = 0;
    for (let at = 1; at < count; at++) if (Math.abs(offsetOf(at) - left) < Math.abs(offsetOf(best) - left)) best = at;
    return best;
  }
  function bring(at: number, smooth: boolean) {
    const box = track.current;
    if (!box || !count) return;
    target.current = at;
    box.scrollTo({ left: offsetOf(at), behavior: smooth && !calm ? "smooth" : "instant" });
    clearTimeout(settle.current);
    settle.current = setTimeout(arrive, 160);
  }
  function arrive() {
    if (drag.current?.moved) return;
    target.current = null;
    setDragging(false);
  }
  function go(at: number) {
    const next = Math.max(0, Math.min(count - 1, at));
    if (next !== active) setValue(next);
    bring(next, true);
  }

  // Follows a changed index from outside, and places the first slide before the first paint.
  useIsoLayoutEffect(() => {
    if (!count) return;
    if (!mounted.current) { mounted.current = true; if (active) bring(active, false); return; }
    if (target.current !== active && nearest(track.current!.scrollLeft) !== active) bring(active, true);
  }, [active, count]);

  // Keeps the same slide centred when the container changes size.
  const activeNow = useRef(active);
  activeNow.current = active;
  useEffect(() => {
    const box = track.current;
    if (!box) return;
    let width = box.clientWidth;
    const watch = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      bring(activeNow.current, false);
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  function scrolled() {
    clearTimeout(settle.current);
    settle.current = setTimeout(arrive, 160);
    if (target.current !== null || drag.current) return;
    const at = nearest(track.current!.scrollLeft);
    if (at !== active) setValue(at);
  }

  // Touch and trackpads scroll natively. A mouse gets the same reach by dragging.
  function down(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if ((event.target as HTMLElement).closest("a,button,input,select,textarea")) return;
    swallow.current = false;
    drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false, last: event.clientX, time: event.timeStamp, speed: 0 };
  }
  function pull(event: PointerEvent<HTMLUListElement>) {
    const now = drag.current;
    if (!now) return;
    if (!now.moved) {
      if (Math.abs(event.clientX - now.x) < 5) return;
      now.moved = true;
      target.current = null;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    const span = event.timeStamp - now.time;
    if (span > 0) now.speed = (event.clientX - now.last) / span;
    now.last = event.clientX;
    now.time = event.timeStamp;
    event.currentTarget.scrollLeft = now.left - (event.clientX - now.x);
  }
  function release(event: PointerEvent<HTMLUListElement>) {
    const now = drag.current;
    drag.current = null;
    if (!now?.moved) return;
    swallow.current = true;
    const flick = event.timeStamp - now.time < 80 ? now.speed : 0;
    const at = nearest(track.current!.scrollLeft);
    // A quick flick moves one slide even when it did not travel half a slide.
    go(at === active && Math.abs(flick) > .35 ? active - Math.sign(flick) : at);
  }

  function key(event: KeyboardEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget) return;
    const next = event.key === "ArrowLeft" ? active - 1 : event.key === "ArrowRight" ? active + 1
      : event.key === "Home" ? 0 : event.key === "End" ? count - 1 : null;
    if (next === null) return;
    event.preventDefault();
    setPlaying(false);
    go(next);
  }

  const running = playing && visible && !held && !dragging && !calm && interval !== undefined && count > 1;
  const advance = useRef(() => {});
  advance.current = () => { if (!document.hidden) go((active + 1) % count); };
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => advance.current(), interval);
    return () => clearInterval(timer);
  }, [running, interval, active]);

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={label}
      className={cx(css.root, className)}
      style={{ "--slide": slideSize, "--turn": `${interval ?? 0}ms` } as CSSProperties}
    >
      <ul
        ref={track}
        id={uid}
        role="group"
        tabIndex={0}
        aria-label={`${label}, slides`}
        className={css.track}
        data-dragging={dragging || undefined}
        onScroll={scrolled}
        onPointerEnter={event => { if (event.pointerType === "mouse") setHeld(true); }}
        onPointerLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)}
        onBlur={() => setHeld(false)}
        onKeyDown={key}
        onPointerDown={down}
        onPointerMove={pull}
        onPointerUp={release}
        onPointerCancel={release}
        onClickCapture={event => {
          // The click that ends a drag is not a click on the slide.
          if (swallow.current) { event.preventDefault(); event.stopPropagation(); swallow.current = false; }
        }}
        onDragStart={event => event.preventDefault()}
      >
        {slides.map((slide, at) => (
          <li
            key={isValidElement(slide) ? slide.key : at}
            role="group"
            aria-roledescription="slide"
            aria-label={slideLabel(at, count)}
            className={css.slide}
            data-active={at === active || undefined}
            onClick={at === active ? undefined : (event: MouseEvent) => { event.preventDefault(); setPlaying(false); go(at); }}
          >
            <div className={css.content} inert={at !== active}>{slide}</div>
          </li>
        ))}
      </ul>
      {count > 1 && (
        <div className={css.controls}>
          {interval !== undefined && !calm && (
            <Button variant="ghost" size="sm" iconOnly aria-label={playing ? "Pause rotation" : "Start rotation"} onClick={() => setPlaying(!playing)}>
              <HugeiconsIcon icon={playing ? PauseIcon : PlayIcon} {...glyph} />
            </Button>
          )}
          <div className={css.dots} data-running={running || undefined} role="group" aria-label="Choose a slide">
            {slides.map((_, at) => (
              <button
                key={at}
                type="button"
                className={css.dot}
                aria-label={`Go to slide ${slideLabel(at, count)}`}
                aria-current={at === active || undefined}
                aria-controls={uid}
                onClick={() => { setPlaying(false); go(at); }}
              ><i /></button>
            ))}
          </div>
          <div className={css.arrows}>
            <Button variant="secondary" size="sm" iconOnly aria-label="Previous slide" aria-controls={uid} aria-disabled={active === 0 || undefined} className={css.arrow}
              onClick={() => { setPlaying(false); go(active - 1); }}>
              <HugeiconsIcon icon={ArrowLeft01Icon} {...glyph} />
            </Button>
            <Button variant="secondary" size="sm" iconOnly aria-label="Next slide" aria-controls={uid} aria-disabled={active === count - 1 || undefined} className={css.arrow}
              onClick={() => { setPlaying(false); go(active + 1); }}>
              <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} />
            </Button>
          </div>
        </div>
      )}
      <VisuallyHidden aria-live={running ? "off" : "polite"}>{`Slide ${slideLabel(active, count)}`}</VisuallyHidden>
    </section>
  );
}

export default Carousel;
