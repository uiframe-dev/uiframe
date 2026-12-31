/* UIFrame. MIT licence. */
"use client";

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, useControllable } from "./core";
import css from "./ImageCompare.module.css";

export type ImageCompareProps = {
  /** The original, on the left or top. Give images their own alt text. */
  before: ReactNode;
  /** The result, on the right or bottom. */
  after: ReactNode;
  /** Divider position in percent from the left or top. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  orientation?: "horizontal" | "vertical";
  /** Captions over the two sides, also read with the divider's position. */
  labels?: readonly [string, string];
  /** Hides the captions on screen. */
  hideLabels?: boolean;
  /** Accessible name of the divider. */
  label?: string;
  /** CSS aspect-ratio of the frame. */
  ratio?: string;
  className?: string;
};

export function ImageCompare({
  before, after, value, defaultValue = 50, onChange, orientation = "horizontal", labels = ["Before", "After"],
  hideLabels = false, label = "Comparison divider", ratio = "3 / 2", className
}: ImageCompareProps) {
  const frame = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; x: number; y: number; moved: boolean; touch: boolean } | null>(null);
  const onHandle = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [at, setAt] = useControllable(value, defaultValue, onChange);
  const vertical = orientation === "vertical";
  const place = Math.max(0, Math.min(100, at));

  function move(next: number) {
    const fixed = Math.round(Math.max(0, Math.min(100, next)) * 10) / 10;
    if (fixed !== place) setAt(fixed);
  }
  function follow(event: PointerEvent) {
    const box = frame.current!.getBoundingClientRect();
    move(vertical ? (event.clientY - box.top) / box.height * 100 : (event.clientX - box.left) / box.width * 100);
  }

  // A mouse moves the divider at once. A finger moves it by dragging or tapping, so a scroll that starts here does nothing.
  function down(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const touch = event.pointerType === "touch";
    press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, touch };
    event.currentTarget.setPointerCapture(event.pointerId);
    handle.current?.focus({ preventScroll: true });
    onHandle.current = !!handle.current?.contains(event.target as Node);
    if (!touch && !onHandle.current) follow(event);
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    const now = press.current;
    if (!now || now.id !== event.pointerId) return;
    if (!now.moved) {
      const far = vertical ? Math.abs(event.clientY - now.y) : Math.abs(event.clientX - now.x);
      if (far < (now.touch ? 6 : 2)) return;
      now.moved = true;
      setDragging(true);
    }
    follow(event);
  }
  function up(event: PointerEvent<HTMLDivElement>) {
    const now = press.current;
    if (now?.touch && !now.moved && event.type === "pointerup") follow(event);
    press.current = null;
    setDragging(false);
  }

  function key(event: KeyboardEvent) {
    const step = event.shiftKey ? 10 : 1;
    // On a vertical comparison the value grows downward, so Down moves the divider down.
    const next = event.key === "ArrowLeft" ? place - step
      : event.key === "ArrowRight" ? place + step
      : event.key === "ArrowUp" ? place + (vertical ? -step : step)
      : event.key === "ArrowDown" ? place + (vertical ? step : -step)
      : event.key === "PageUp" ? place + (vertical ? -10 : 10)
      : event.key === "PageDown" ? place + (vertical ? 10 : -10)
      : event.key === "Home" ? 0 : event.key === "End" ? 100 : null;
    if (next === null) return;
    event.preventDefault();
    move(next);
  }

  const share = Math.round(place);
  return (
    <div
      ref={frame}
      className={cx(css.frame, className)}
      data-orientation={orientation}
      data-dragging={dragging || undefined}
      style={{ aspectRatio: ratio, "--at": `${place}%`, "--rest": `${100 - place}%` } as CSSProperties}
      onPointerDown={down}
      // The browser's own mouse press would take focus off the handle again.
      onMouseDown={event => { if (event.button === 0) event.preventDefault(); }}
      onPointerMove={drag}
      onPointerUp={up}
      onPointerCancel={up}
      // The frame captures the pointer, so clicks on the handle arrive here.
      onDoubleClick={() => { if (onHandle.current) move(50); }}
    >
      <div className={cx(css.layer, css.after)}>{after}</div>
      <div className={cx(css.layer, css.before)}>{before}</div>
      {!hideLabels && (
        <>
          <span className={css.caption} data-side="before" data-hidden={place < 18 || undefined} aria-hidden="true">{labels[0]}</span>
          <span className={css.caption} data-side="after" data-hidden={place > 82 || undefined} aria-hidden="true">{labels[1]}</span>
        </>
      )}
      <div className={css.divider}>
        <div
          ref={handle}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-orientation={orientation}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={share}
          aria-valuetext={`${share}% ${labels[0]}, ${100 - share}% ${labels[1]}`}
          className={css.handle}
          onKeyDown={key}
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} {...glyph} size={14} strokeWidth={2} />
          <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} size={14} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

export default ImageCompare;
