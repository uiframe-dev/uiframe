/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircleIcon, ArrowUpDownIcon, ColorPickerIcon, MinusSignIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { cx, glyph, Portal, springs, useAnchored, useControllable, useDismiss, useFocusTrap, useRoving, useReducedMotion } from "./core";
import { DatePickerTrigger } from "./DatePickerTrigger";
import { Field } from "./Field";
import css from "./ColorPicker.module.css";

/** Hue in degrees, the rest from 0 to 1. */
export type ColorPickerHsva = { h: number; s: number; v: number; a: number };
export type ColorPickerFormat = "hex" | "rgb" | "hsl" | "oklch";

export type ColorPickerProps = {
  label: string;
  /** Hex, rgb(), hsl() or oklch(). */
  value?: string;
  defaultValue?: string;
  /** Always uppercase hex, with two alpha digits when the colour is not opaque. */
  onChange?: (hex: string) => void;
  hint?: string;
  error?: string;
  /** Offers opacity. Default true. */
  alpha?: boolean;
  /** The colour this one will sit on. Adds the WCAG contrast row. */
  against?: string;
  /** Saved colours. */
  swatches?: readonly string[];
  defaultSwatches?: readonly string[];
  onSwatchesChange?: (swatches: readonly string[]) => void;
  /** Saving past this drops the oldest. */
  maxSwatches?: number;
  defaultFormat?: ColorPickerFormat;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
};

type Rgb = [number, number, number]; // 0 to 1
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const round = (value: number, digits = 0) => Number(value.toFixed(digits));

function toRgb({ h, s, v }: ColorPickerHsva): Rgb {
  const channel = (offset: number) => {
    const k = (offset + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [channel(5), channel(3), channel(1)];
}
/** Greys have no hue and black has no saturation: the ones passed in are kept, so the thumbs do not jump. */
function fromRgb([r, g, b]: Rgb, a: number, keep?: ColorPickerHsva): ColorPickerHsva {
  const v = Math.max(r, g, b), spread = v - Math.min(r, g, b);
  if (v === 0) return { h: keep?.h ?? 0, s: keep?.s ?? 0, v, a };
  if (spread < 1e-6) return { h: keep?.h ?? 0, s: 0, v, a };
  const turn = v === r ? (g - b) / spread : v === g ? 2 + (b - r) / spread : 4 + (r - g) / spread;
  return { h: (turn * 60 + 360) % 360, s: spread / v, v, a };
}
const toLinear = (c: number) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const toGamma = (c: number) => c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055;
function toOklch(rgb: Rgb): Rgb {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b);
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b);
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const x = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, y = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(x, y), (Math.atan2(y, x) * 180 / Math.PI + 360) % 360];
}
function fromOklch(lightness: number, chroma: number, hue: number): Rgb {
  const x = chroma * Math.cos(hue * Math.PI / 180), y = chroma * Math.sin(hue * Math.PI / 180);
  const l = (lightness + .3963377774 * x + .2158037573 * y) ** 3;
  const m = (lightness - .1055613458 * x - .0638541728 * y) ** 3;
  const s = (lightness - .0894841775 * x - 1.291485548 * y) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + .2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
    -.0041960863 * l - .7034186147 * m + 1.707614701 * s
  ].map(channel => clamp(toGamma(Math.max(0, channel)))) as Rgb;
}

/** Reads hex, rgb(), hsl() and oklch(), with commas or spaces. Null for anything else. */
export function colorPickerParse(input: string, keep?: ColorPickerHsva): ColorPickerHsva | null {
  const text = input.trim().toLowerCase();
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text)?.[1];
  if (hex) {
    const full = hex.length < 6 ? Array.from(hex, digit => digit + digit).join("") : hex;
    const [r, g, b, a = 255] = (full.match(/../g) ?? []).map(pair => parseInt(pair, 16));
    return fromRgb([r / 255, g / 255, b / 255], a / 255, keep);
  }
  const call = /^(rgb|hsl|oklch)a?\(([^)]+)\)$/.exec(text);
  if (!call) return null;
  const parts = call[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4 || !parts.every(part => /^[+-]?(\d+\.?\d*|\.\d+)(%|deg)?$/.test(part))) return null;
  /** A percentage of `whole`, or the plain number. */
  const read = (part: string, whole: number) => part.endsWith("%") ? parseFloat(part) / 100 * whole : parseFloat(part);
  const a = parts[3] === undefined ? 1 : clamp(read(parts[3], 1));
  if (call[1] === "rgb") return fromRgb(parts.slice(0, 3).map(part => clamp(read(part, 255) / 255)) as Rgb, a, keep);
  if (call[1] === "oklch") return fromRgb(fromOklch(clamp(read(parts[0], 1)), Math.max(0, read(parts[1], .4)), parseFloat(parts[2])), a, keep);
  const h = (parseFloat(parts[0]) % 360 + 360) % 360, s = clamp(parseFloat(parts[1]) / 100), l = clamp(parseFloat(parts[2]) / 100);
  const v = l + s * Math.min(l, 1 - l);
  return { h, s: v ? 2 * (1 - l / v) : 0, v, a };
}
/** Uppercase hex, with alpha digits below full opacity. */
export function colorPickerHex(color: ColorPickerHsva): string {
  const pair = (channel: number) => Math.round(clamp(channel) * 255).toString(16).padStart(2, "0");
  return ("#" + toRgb(color).map(pair).join("") + (Math.round(color.a * 255) < 255 ? pair(color.a) : "")).toUpperCase();
}
function write(color: ColorPickerHsva, format: ColorPickerFormat): string {
  if (format === "hex") return colorPickerHex(color);
  const rgb = toRgb(color), tail = color.a < .995 ? ` / ${Math.round(color.a * 100)}%` : "";
  if (format === "rgb") return `rgb(${rgb.map(channel => Math.round(channel * 255)).join(" ")}${tail})`;
  if (format === "oklch") {
    const [l, c, h] = toOklch(rgb);
    return `oklch(${round(l * 100, 1)}% ${round(c, 3)} ${c < .002 ? 0 : round(h, 1)}${tail})`;
  }
  const l = color.v * (1 - color.s / 2), s = l === 0 || l === 1 ? 0 : (color.v - l) / Math.min(l, 1 - l);
  return `hsl(${Math.round(color.h) % 360} ${Math.round(s * 100)}% ${Math.round(l * 100)}%${tail})`;
}
function contrast(color: ColorPickerHsva, backdrop: ColorPickerHsva) {
  const under = toRgb(backdrop), light = (rgb: Rgb) => {
    const [r, g, b] = rgb.map(toLinear);
    return .2126 * r + .7152 * g + .0722 * b;
  };
  const a = light(toRgb(color).map((channel, index) => channel * color.a + under[index] * (1 - color.a)) as Rgb), b = light(under);
  return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}

const formats: ColorPickerFormat[] = ["hex", "rgb", "hsl", "oklch"];
const rainbow = `linear-gradient(to right, ${[0, 60, 120, 180, 240, 300, 360].map((hue, index) => `hsl(${hue} 100% 50%) calc(var(--inset) + (100% - 2 * var(--inset)) * ${index / 6})`).join(", ")})`;
type Dropper = { open: () => Promise<{ sRGBHex: string }> };

/** Pointer capture plus a 0 to 1 position inside the element, used by the area and both strips. */
function useSurface(onMove: (x: number, y: number) => void, focus: () => void) {
  const [held, setHeld] = useState(false);
  const read = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect(), inset = parseFloat(getComputedStyle(event.currentTarget).getPropertyValue("--inset")) || 0;
    onMove(clamp((event.clientX - box.left - inset) / (box.width - inset * 2)), clamp((event.clientY - box.top) / box.height));
  };
  return {
    held,
    handlers: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setHeld(true);
        focus();
        read(event);
      },
      onPointerMove(event: PointerEvent<HTMLElement>) { if (held) read(event); },
      onPointerUp() { setHeld(false); },
      onPointerCancel() { setHeld(false); }
    }
  };
}

type StripProps = {
  label: string; value: number; max: number; text: string; kind: "hue" | "alpha"; onChange: (value: number) => void;
};
function Strip({ label, value, max, text, kind, onChange }: StripProps) {
  const thumb = useRef<HTMLDivElement>(null);
  const { held, handlers } = useSurface(x => onChange(x * max), () => thumb.current?.focus({ preventScroll: true }));
  const unit = max / (kind === "hue" ? 360 : 100);
  function keys(event: KeyboardEvent) {
    const size = event.shiftKey ? 10 : 1;
    const next = ({
      ArrowRight: value + unit * size, ArrowUp: value + unit * size, ArrowLeft: value - unit * size, ArrowDown: value - unit * size,
      PageUp: value + unit * 10, PageDown: value - unit * 10, Home: 0, End: max
    } as Record<string, number>)[event.key];
    if (next === undefined || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    onChange(clamp(next, 0, max));
  }
  return (
    <div className={css.strip} data-kind={kind} data-held={held || undefined} {...handlers}
      style={kind === "hue" ? { "--rainbow": rainbow } as CSSProperties : undefined}>
      <div ref={thumb} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={kind === "hue" ? 360 : 100}
        aria-valuenow={Math.round(value / unit)} aria-valuetext={text} aria-orientation="horizontal"
        className={css.thumb} style={{ left: `calc(var(--inset) + (100% - 2 * var(--inset)) * ${value / max})` }} onKeyDown={keys} />
    </div>
  );
}

export function ColorPicker({
  label, value: given, defaultValue = "#2F6BFF", onChange, hint, error, alpha = true, against,
  swatches: givenSwatches, defaultSwatches = [], onSwatchesChange, maxSwatches = 7, defaultFormat = "hex",
  disabled = false, name, id, className
}: ColorPickerProps) {
  const auto = useId();
  const field = id ?? auto;
  const reduced = useReducedMotion();
  const [value, setValue] = useControllable(given, defaultValue, onChange);
  const [swatches, setSwatches] = useControllable<readonly string[]>(givenSwatches, defaultSwatches, onSwatchesChange);
  const [inner, setInner] = useState<ColorPickerHsva>(() => colorPickerParse(value) ?? { h: 0, s: 0, v: 0, a: 1 });
  const [format, setFormat] = useState(defaultFormat);
  const [typed, setTyped] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [open, setOpen] = useState(false);
  const [dropper, setDropper] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const refocus = useRef<number | null>(null);
  const place = useAnchored(trigger, layer, open, { gap: 6 });
  useDismiss(open, () => setOpen(false), [trigger, layer]);
  useFocusTrap(layer, open);
  useEffect(() => setDropper("EyeDropper" in window), []);

  // The working colour keeps the hue of greys, which hex cannot. A value from outside replaces it.
  const outer = colorPickerParse(value, inner);
  const color = outer && colorPickerHex(outer) !== colorPickerHex(inner) ? outer : inner;
  const hex = colorPickerHex(color);

  function update(next: ColorPickerHsva) {
    const whole = alpha ? next : { ...next, a: 1 };
    setInner(whole);
    setTyped(null);
    setWrong(false);
    const to = colorPickerHex(whole);
    if (to !== hex) setValue(to);
  }
  function apply() {
    if (typed === null) return;
    const next = colorPickerParse(typed, color);
    if (next) update(next);
    else setWrong(true);
  }

  const area = useSurface((x, y) => update({ ...color, s: x, v: 1 - y }), () => spot.current?.focus({ preventScroll: true }));
  function areaKeys(event: KeyboardEvent) {
    const size = event.shiftKey ? .1 : .01;
    const step = ({ ArrowRight: [size, 0], ArrowLeft: [-size, 0], ArrowUp: [0, size], ArrowDown: [0, -size] } as Record<string, number[]>)[event.key];
    if (!step || event.metaKey || event.ctrlKey || event.altKey) return;
    event.preventDefault();
    update({ ...color, s: clamp(color.s + step[0]), v: clamp(color.v + step[1]) });
  }

  const saved = swatches.findIndex(swatch => { const parsed = colorPickerParse(swatch); return !!parsed && colorPickerHex(parsed) === hex; });
  const roving = useRoving({ selector: "[role=option]", orientation: "horizontal" });
  function remove(index: number) {
    refocus.current = Math.min(index, swatches.length - 2);
    setSwatches(swatches.filter((_, at) => at !== index));
  }
  function swatchKeys(event: KeyboardEvent, index: number) {
    if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); remove(index); return; }
    if (!event.altKey || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
    event.preventDefault();
    event.stopPropagation();
    const to = index + (event.key === "ArrowLeft" ? -1 : 1);
    if (to < 0 || to >= swatches.length) return;
    const next = [...swatches];
    [next[index], next[to]] = [next[to], next[index]];
    refocus.current = to;
    setSwatches(next);
  }
  useEffect(() => {
    if (refocus.current === null) return;
    const options = row.current?.querySelectorAll<HTMLElement>("[role=option]");
    const target = options?.[refocus.current] ?? layer.current?.querySelector<HTMLElement>("[data-save]");
    refocus.current = null;
    target?.focus({ preventScroll: true });
  }, [swatches]);

  async function sample() {
    try {
      const picked = await new (window as unknown as { EyeDropper: new () => Dropper }).EyeDropper().open();
      const next = colorPickerParse(picked.sRGBHex, color);
      if (next) update({ ...next, a: color.a });
    } catch { /* Leaving the eyedropper with Escape changes nothing. */ }
  }

  const backdrop = against ? colorPickerParse(against) : null;
  const score = backdrop ? contrast(color, backdrop) : 0;
  const grade = score >= 7 ? "AAA" : score >= 4.5 ? "AA" : score >= 3 ? "AA large" : "Fails";
  const paint = {
    "--pick": hex, "--solid": colorPickerHex({ ...color, a: 1 }), "--pure": `hsl(${color.h} 100% 50%)`,
    "--night": "#000", "--backdrop": against
  } as CSSProperties;

  return (
    <div className={cx(css.root, className)}>
      <Field label={label} htmlFor={field} hint={hint} error={error}>
        <DatePickerTrigger ref={trigger} id={field} popup="dialog" open={open} disabled={disabled} text={hex} placeholder="Pick a color"
          icon={<span className={css.chip} style={paint} />} invalid={!!error}
          aria-describedby={hint || error ? `${field}-message` : undefined} aria-controls={open ? `${field}-layer` : undefined}
          onClick={() => setOpen(!open)}
          onKeyDown={event => { if (event.key === "ArrowDown" && !open) { event.preventDefault(); setOpen(true); } }} />
      </Field>
      {name && <input type="hidden" name={name} value={hex} disabled={disabled} />}
      <Portal>
        <AnimatePresence onExitComplete={() => { setTyped(null); setWrong(false); }}>
          {open && (
            <motion.div ref={layer} id={`${field}-layer`} role="dialog" aria-label={`${label} picker`} className={css.layer}
              style={{ ...place.style, ...paint, visibility: "visible" }}
              initial={{ opacity: 0, scale: reduced ? 1 : .96 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduced ? 1 : .98, transition: { duration: reduced ? 0 : .12 } }}
              transition={reduced ? { duration: 0 } : { ...springs.move, opacity: { duration: .14 } }}>
              <div className={css.area} data-held={area.held || undefined} {...area.handlers}>
                <div ref={spot} role="slider" tabIndex={0} data-autofocus="" aria-roledescription="2D slider" aria-label="Saturation and brightness"
                  aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(color.s * 100)}
                  aria-valuetext={`Saturation ${Math.round(color.s * 100)}%, brightness ${Math.round(color.v * 100)}%`}
                  className={css.thumb} style={{ left: `${color.s * 100}%`, top: `${(1 - color.v) * 100}%` }} onKeyDown={areaKeys} />
              </div>
              <div className={css.strips}>
                <div>
                  <Strip kind="hue" label="Hue" value={color.h} max={360} text={`${Math.round(color.h)} degrees`}
                    onChange={h => update({ ...color, h })} />
                  {alpha && <Strip kind="alpha" label="Opacity" value={color.a} max={1} text={`${Math.round(color.a * 100)}%`}
                    onChange={a => update({ ...color, a })} />}
                </div>
                {dropper && (
                  <Button variant="secondary" size="sm" iconOnly aria-label="Pick a color from the screen" onClick={sample}>
                    <HugeiconsIcon icon={ColorPickerIcon} {...glyph} />
                  </Button>
                )}
              </div>
              <div>
                <div className={css.entry} data-invalid={wrong || undefined}>
                  <button type="button" className={css.format} aria-label={`Format ${format.toUpperCase()}, switch to ${formats[(formats.indexOf(format) + 1) % 4].toUpperCase()}`}
                    onClick={() => { setFormat(formats[(formats.indexOf(format) + 1) % 4]); setTyped(null); setWrong(false); }}>
                    {format.toUpperCase()}
                    <HugeiconsIcon icon={ArrowUpDownIcon} {...glyph} size={12} />
                  </button>
                  <input aria-label="Color value" value={typed ?? write(color, format)} spellCheck={false} autoComplete="off" autoCapitalize="off"
                    aria-invalid={wrong || undefined} aria-describedby={wrong ? `${field}-wrong` : undefined}
                    onChange={event => { setTyped(event.target.value); setWrong(false); }} onBlur={apply}
                    onKeyDown={event => {
                      if (event.key === "Enter") { event.preventDefault(); apply(); }
                      // Escape first drops the typed text, and only then closes the picker.
                      else if (event.key === "Escape" && typed !== null) { event.preventDefault(); setTyped(null); setWrong(false); }
                    }} />
                </div>
                <p id={`${field}-wrong`} role="status" className={css.wrong}>
                  {wrong && <><HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={14} /><span>Enter a hex, rgb, hsl or oklch color</span></>}
                </p>
              </div>
              {backdrop && (
                <div className={css.contrast}>
                  <span className={css.sample} aria-hidden="true">Aa</span>
                  <span className={css.score}>{(Math.floor(score * 100) / 100).toFixed(2)}:1</span>
                  <span className={css.against}>contrast on {colorPickerHex(backdrop)}</span>
                  <span className={css.grade}><Badge tone={score >= 4.5 ? "green" : score >= 3 ? "amber" : "red"}>{grade}</Badge></span>
                </div>
              )}
              {(swatches.length > 0 || onSwatchesChange || givenSwatches === undefined) && (
                <div className={css.saved}>
                  <div ref={row} role="listbox" aria-orientation="horizontal" className={css.swatches} onKeyDown={roving}
                    aria-label="Saved colors. Alt with an arrow moves one, Delete removes it.">
                    {swatches.map((swatch, index) => (
                      <button key={swatch} type="button" role="option" aria-selected={index === saved} aria-label={swatch.toUpperCase()}
                        className={css.swatch} tabIndex={index === Math.max(saved, 0) ? 0 : -1}
                        onKeyDown={event => swatchKeys(event, index)}
                        onClick={() => { const next = colorPickerParse(swatch, color); if (next) update(next); }}>
                        <span className={css.chip} style={{ "--pick": swatch } as CSSProperties} />
                      </button>
                    ))}
                    {swatches.length === 0 && <span className={css.none}>No saved colors</span>}
                  </div>
                  <Button variant="secondary" size="sm" iconOnly data-save="" aria-label={saved >= 0 ? `Remove ${hex} from saved` : `Save ${hex}`}
                    onClick={() => setSwatches(saved >= 0 ? swatches.filter((_, index) => index !== saved) : [...swatches, hex].slice(-maxSwatches))}>
                    <HugeiconsIcon icon={saved >= 0 ? MinusSignIcon : PlusSignIcon} {...glyph} />
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
    </div>
  );
}

export default ColorPicker;
