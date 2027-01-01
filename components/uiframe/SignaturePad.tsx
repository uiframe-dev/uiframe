/* UIFrame. MIT licence. */
"use client";

import {
  useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState,
  type KeyboardEvent, type PointerEvent, type ReactNode, type Ref
} from "react";
import { motion } from "motion/react";
import { Delete02Icon, Download04Icon, Redo02Icon, Undo02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "./Button";
import { VisuallyHidden, cx, glyph, springs, useRoving, useReducedMotion } from "./core";
import { Segmented, TextInput } from "./Field";
import css from "./SignaturePad.module.css";

export type SignaturePadInk = "black" | "blue";
export type SignaturePadWidth = "fine" | "medium" | "bold";
/** One pen stroke in the pad's own 600 × 240 space, with the line width at every point. */
export type SignaturePadStroke = { ink: SignaturePadInk; points: { x: number; y: number; w: number }[] };

export type SignaturePadValue = {
  method: "drawn" | "typed";
  /** Transparent PNG, cropped to the signature. Always dark ink, whatever the theme. */
  dataUrl: string;
  /** What the signer typed. Empty for a drawn signature. */
  text: string;
  /** What the signer drew. Empty for a typed signature. */
  strokes: SignaturePadStroke[];
};

export type SignaturePadHandle = {
  /** `message` is announced instead of "Signature cleared", such as "Signature saved." after the host took a copy. */
  clear: (message?: string) => void;
  undo: () => void;
  toDataURL: () => string | null;
};

export type SignaturePadProps = {
  /** Called when a stroke ends and after every edit. Null when the pad is empty. */
  onChange?: (value: SignaturePadValue | null) => void;
  defaultStrokes?: SignaturePadStroke[];
  /** Accessible name of the field. */
  label?: string;
  /** Printed under the line, such as the signer's full name. */
  signer?: string;
  hint?: string;
  /** Lets people type their name instead of drawing. Turn off only when a drawing is legally required. */
  allowTyping?: boolean;
  /** File name of the downloaded PNG, without extension. */
  fileName?: string;
  invalid?: boolean;
  disabled?: boolean;
  className?: string;
  ref?: Ref<SignaturePadHandle>;
};

const WIDE = 600, TALL = 240, LINE = TALL * .72;
const nibs: Record<SignaturePadWidth, number> = { fine: 2.4, medium: 3.6, bold: 5.6 };
const script = (size: number) => `italic 400 ${size}px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive`;

type Point = SignaturePadStroke["points"][number];
type Paint = Record<SignaturePadInk, string>;
const between = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: (a.w + b.w) / 2 });

/** Draws the part of a stroke that ends at point `index`: a curve through the midpoints, its width easing along it. */
function drawPiece(ctx: CanvasRenderingContext2D, points: Point[], index: number) {
  const here = points[index], back = points[index - 1];
  const from = index > 1 ? between(points[index - 2], back) : back;
  const to = between(back, here);
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2));
  let x = from.x, y = from.y;
  for (let step = 1; step <= steps; step++) {
    const t = step / steps, u = 1 - t;
    const nx = u * u * from.x + 2 * u * t * back.x + t * t * to.x;
    const ny = u * u * from.y + 2 * u * t * back.y + t * t * to.y;
    ctx.beginPath();
    ctx.lineWidth = from.w + (to.w - from.w) * t;
    ctx.moveTo(x, y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    x = nx; y = ny;
  }
}

function drawEnd(ctx: CanvasRenderingContext2D, points: Point[]) {
  const last = points[points.length - 1];
  ctx.beginPath();
  if (points.length === 1) { ctx.arc(last.x, last.y, last.w * .7, 0, Math.PI * 2); ctx.fill(); return; }
  const from = between(points[points.length - 2], last);
  ctx.lineWidth = last.w;
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function prepare(ctx: CanvasRenderingContext2D, colour: string) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
}

function drawStrokes(ctx: CanvasRenderingContext2D, strokes: SignaturePadStroke[], paint: Paint) {
  for (const { ink, points } of strokes) {
    prepare(ctx, paint[ink]);
    for (let index = 1; index < points.length; index++) drawPiece(ctx, points, index);
    if (points.length) drawEnd(ctx, points);
  }
}

/** Writes the typed name on the line, as large as the pad allows. Returns the box it covers. */
function drawText(ctx: CanvasRenderingContext2D, text: string, colour: string) {
  ctx.font = script(72);
  const size = Math.min(72, 72 * (WIDE * .82) / Math.max(1, ctx.measureText(text).width));
  ctx.font = script(size);
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.fillText(text, WIDE / 2, LINE - 10);
  const width = ctx.measureText(text).width;
  return { left: (WIDE - width) / 2 - size * .3, right: (WIDE + width) / 2 + size * .3, top: LINE - 10 - size, bottom: LINE - 10 + size * .5 };
}

/** Renders a signature to a transparent PNG data URL, cropped to its ink. Browser only. Null when there is nothing to draw. */
export function signaturePadToPng(
  source: { strokes?: SignaturePadStroke[]; text?: string }, { ink = "black", blue = "blue", scale = 3 }:
  { ink?: SignaturePadInk; blue?: string; scale?: number } = {}
): string | null {
  const strokes = source.strokes ?? [], text = source.text?.trim() ?? "";
  // The file is ink on paper, not interface, so it does not follow the theme.
  const paint: Paint = { black: "black", blue };
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx || (!strokes.length && !text)) return null;
  let box = { left: 0, right: WIDE, top: 0, bottom: TALL };
  if (text) box = drawText(ctx, text, paint[ink]);
  else {
    const points = strokes.flatMap(stroke => stroke.points);
    box = {
      left: Math.min(...points.map(p => p.x)) - 10, right: Math.max(...points.map(p => p.x)) + 10,
      top: Math.min(...points.map(p => p.y)) - 10, bottom: Math.max(...points.map(p => p.y)) + 10
    };
  }
  canvas.width = Math.ceil((box.right - box.left) * scale);
  canvas.height = Math.ceil((box.bottom - box.top) * scale);
  ctx.setTransform(scale, 0, 0, scale, -box.left * scale, -box.top * scale);
  if (text) drawText(ctx, text, paint[ink]); else drawStrokes(ctx, strokes, paint);
  return canvas.toDataURL("image/png");
}

function Choice<T extends string>({ label, value, options, onChange, disabled, children }: {
  label: string; value: T; options: readonly T[]; onChange: (value: T) => void; disabled: boolean; children: (option: T) => ReactNode;
}) {
  const mark = useId();
  const reduced = useReducedMotion();
  const roving = useRoving({ selector: '[role="radio"]', orientation: "both" });
  return (
    <div role="radiogroup" aria-label={label} className={css.choice} onKeyDown={event => {
      roving(event);
      const target = (document.activeElement as HTMLElement | null)?.dataset.value;
      if (event.isDefaultPrevented() && target) onChange(target as T);
    }}>
      {options.map(option => (
        <button key={option} type="button" role="radio" aria-checked={option === value} aria-label={option[0].toUpperCase() + option.slice(1)}
          data-value={option} disabled={disabled} tabIndex={option === value ? 0 : -1} className={css.option} onClick={() => onChange(option)}>
          {option === value && (
            <motion.span className={css.picked} layoutId={mark} layoutDependency={value} style={{ borderRadius: 10 }}
              transition={reduced ? { duration: 0 } : springs.snap} aria-hidden="true" />
          )}
          {children(option)}
        </button>
      ))}
    </div>
  );
}

export function SignaturePad({
  onChange, defaultStrokes, label = "Signature", signer, hint = "Sign here", allowTyping = true,
  fileName = "signature", invalid = false, disabled = false, className, ref
}: SignaturePadProps) {
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ stroke: SignaturePadStroke; pointer: number; time: number } | null>(null);
  const [history, setHistory] = useState<{ list: SignaturePadStroke[][]; at: number }>(() => ({ list: [defaultStrokes ?? []], at: 0 }));
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [text, setText] = useState("");
  const [ink, setInk] = useState<SignaturePadInk>("black");
  const [width, setWidth] = useState<SignaturePadWidth>("medium");
  const [drawing, setDrawing] = useState(false);
  const [news, setNews] = useState("");
  // The ink as it was just before a clear, wiped away over the empty pad.
  const [wiped, setWiped] = useState<string | null>(null);

  const strokes = history.list[history.at];
  const typing = mode === "type";
  const empty = typing ? !text.trim() : !strokes.length;
  const latest = useRef(onChange);
  latest.current = onChange;

  const token = (name: string) => canvas.current ? getComputedStyle(canvas.current).getPropertyValue(name).trim() : "";
  const png = (from = { strokes: typing ? [] : strokes, text: typing ? text : "" }, tint = ink) =>
    signaturePadToPng(from, { ink: tint, blue: token("--uf-fill") });

  function report(next: { strokes?: SignaturePadStroke[]; text?: string }, tint = ink) {
    const from = { strokes: next.strokes ?? [], text: next.text?.trim() ?? "" };
    const dataUrl = png(from, tint);
    latest.current?.(dataUrl ? { method: from.text ? "typed" : "drawn", dataUrl, ...from } : null);
  }

  // Redraws everything at the real pixel size. Runs on edits, on resize, on zoom and when the theme changes.
  const repaint = useCallback(() => {
    const node = canvas.current, ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const ratio = window.devicePixelRatio || 1, wide = Math.round(node.clientWidth * ratio), tall = Math.round(node.clientHeight * ratio);
    if (node.width !== wide || node.height !== tall) { node.width = wide; node.height = tall; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, wide, tall);
    ctx.setTransform(wide / WIDE, 0, 0, tall / TALL, 0, 0);
    const style = getComputedStyle(node);
    const paint: Paint = { black: style.getPropertyValue("--uf-ink").trim(), blue: style.getPropertyValue("--uf-accent").trim() };
    if (typing) { if (text.trim()) drawText(ctx, text.trim(), paint[ink]); }
    else drawStrokes(ctx, live.current ? [...strokes, live.current.stroke] : strokes, paint);
  }, [strokes, typing, text, ink]);

  useLayoutEffect(repaint, [repaint]);
  useEffect(() => {
    const size = new ResizeObserver(repaint);
    if (canvas.current) size.observe(canvas.current);
    const theme = new MutationObserver(repaint);
    // A host can scope the theme to a panel rather than the document.
    for (let node = canvas.current?.parentElement; node; node = node.parentElement) {
      theme.observe(node, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    }
    const scheme = window.matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", repaint);
    window.addEventListener("resize", repaint);
    return () => { size.disconnect(); theme.disconnect(); scheme.removeEventListener("change", repaint); window.removeEventListener("resize", repaint); };
  }, [repaint]);

  function place(event: { clientX: number; clientY: number }) {
    const box = canvas.current!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width * WIDE, y: (event.clientY - box.top) / box.height * TALL };
  }

  function down(event: PointerEvent<HTMLCanvasElement>) {
    if (disabled || typing || live.current || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    live.current = {
      stroke: { ink, points: [{ ...place(event), w: nibs[width] * .8 }] }, pointer: event.pointerId, time: event.timeStamp
    };
    setDrawing(true);
  }
  function move(event: PointerEvent<HTMLCanvasElement>) {
    const pen = live.current, ctx = canvas.current?.getContext("2d");
    if (!pen || !ctx || pen.pointer !== event.pointerId) return;
    const batch = event.nativeEvent.getCoalescedEvents?.() ?? [];
    prepare(ctx, token(pen.stroke.ink === "black" ? "--uf-ink" : "--uf-accent"));
    for (const sample of batch.length ? batch : [event.nativeEvent]) {
      const { points } = pen.stroke, last = points[points.length - 1], spot = place(sample);
      const distance = Math.hypot(spot.x - last.x, spot.y - last.y);
      if (distance < 1.5) continue;
      const speed = distance / Math.max(1, sample.timeStamp - pen.time);
      // A real pen reports pressure. For mouse and finger, ink thins as the hand speeds up.
      const press = sample.pointerType === "pen" && sample.pressure > 0 ? .5 + sample.pressure : 1.25 - Math.min(speed / 2.4, 1) * .8;
      points.push({ ...spot, w: last.w * .7 + nibs[width] * press * .3 });
      pen.time = sample.timeStamp;
      drawPiece(ctx, points, points.length - 1);
    }
  }
  function up(event: PointerEvent<HTMLCanvasElement>) {
    const pen = live.current;
    if (!pen || pen.pointer !== event.pointerId) return;
    live.current = null;
    setDrawing(false);
    const next = [...strokes, pen.stroke];
    commit(next, `Stroke ${next.length} added.`);
  }

  function commit(next: SignaturePadStroke[], message: string) {
    setHistory(({ list, at }) => {
      const kept = [...list.slice(0, at + 1), next].slice(-60);
      return { list: kept, at: kept.length - 1 };
    });
    setNews(message);
    report({ strokes: next });
  }
  function step(by: -1 | 1) {
    const at = history.at + by;
    if (typing || disabled || !history.list[at]) return;
    setHistory({ ...history, at });
    setNews(by < 0 ? "Undone." : "Redone.");
    report({ strokes: history.list[at] });
  }
  function clear(message?: string) {
    if (disabled || empty) return;
    if (typing) { setText(""); report({ text: "" }); setNews(message ?? "Name cleared."); }
    else {
      if (canvas.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setWiped(canvas.current.toDataURL());
      commit([], message ?? "Signature cleared. Undo brings it back.");
    }
  }
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).tagName === "INPUT") return;
    if ((event.key === "Delete" || event.key === "Backspace") && event.target === canvas.current) { event.preventDefault(); clear(); return; }
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    event.preventDefault();
    step(key === "y" || event.shiftKey ? 1 : -1);
  }
  function download() {
    const url = png();
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName + ".png";
    link.click();
  }

  useImperativeHandle(ref, () => ({ clear, undo: () => step(-1), toDataURL: () => png() }));

  const tool = (name: string, icon: typeof Undo02Icon, off: boolean, run: () => void) => (
    <Button variant="ghost" size="sm" iconOnly className={css.tool} aria-label={name} title={name}
      aria-disabled={off || undefined} onClick={off ? undefined : run}>
      <HugeiconsIcon icon={icon} {...glyph} />
    </Button>
  );
  const state = typing ? (empty ? "empty" : `typed as ${text.trim()}`)
    : empty ? "empty" : `${strokes.length} ${strokes.length === 1 ? "stroke" : "strokes"}`;

  return (
    <div role="group" aria-label={label} className={cx(css.root, className)} data-disabled={disabled || undefined} onKeyDown={keys}>
      {allowTyping && (
        <div className={css.modes}>
          <Segmented label="Signing method" value={mode} disabled={disabled}
            options={[{ value: "draw", label: "Draw" }, { value: "type", label: "Type" }]}
            onChange={next => {
              setMode(next as "draw" | "type");
              report(next === "type" ? { text } : { strokes });
            }} />
        </div>
      )}
      <div className={css.pad} data-drawing={drawing || undefined} data-typing={typing || undefined} data-invalid={invalid || undefined}>
        <span className={css.line} aria-hidden="true" />
        {!typing && empty && !drawing && <span className={css.hint} aria-hidden="true">{hint}</span>}
        {signer && <span className={css.signer}>{signer}</span>}
        <canvas ref={canvas} role="img" aria-label={`${label}, ${state}`} tabIndex={disabled || typing ? undefined : 0}
          aria-keyshortcuts={typing ? undefined : "Delete Control+Z Control+Y"}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
        {wiped && <img key={wiped} className={css.wipe} src={wiped} alt="" aria-hidden="true" onAnimationEnd={() => setWiped(null)} />}
      </div>
      {typing && (
        <TextInput id={id + "-name"} aria-label="Type your full name" placeholder="Type your full name" value={text}
          disabled={disabled} invalid={invalid || undefined} autoComplete="name" maxLength={60}
          onChange={event => { setText(event.target.value); setNews(""); report({ text: event.target.value }); }} />
      )}
      <div className={css.bar}>
        <div className={css.pens}>
          <Choice label="Ink colour" value={ink} options={["black", "blue"] as const} disabled={disabled} onChange={next => {
            setInk(next);
            if (typing && text.trim()) report({ text }, next);
          }}>
            {option => <span className={css.swatch} data-ink={option} />}
          </Choice>
          {!typing && (
            <Choice label="Line width" value={width} options={["fine", "medium", "bold"] as const} disabled={disabled} onChange={setWidth}>
              {option => <svg className={css.nib} viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r={nibs[option] * .85} /></svg>}
            </Choice>
          )}
        </div>
        <div className={css.tools}>
          {!typing && tool("Undo", Undo02Icon, disabled || history.at === 0, () => step(-1))}
          {!typing && tool("Redo", Redo02Icon, disabled || history.at === history.list.length - 1, () => step(1))}
          {tool("Download PNG", Download04Icon, disabled || empty, download)}
          {tool("Clear", Delete02Icon, disabled || empty, () => clear())}
        </div>
      </div>
      <VisuallyHidden role="status">{news}</VisuallyHidden>
    </div>
  );
}

export default SignaturePad;
