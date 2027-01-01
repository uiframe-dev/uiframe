/* UIFrame. MIT licence. */
"use client";

import {
  Fragment, createContext, isValidElement, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ComponentPropsWithRef, type KeyboardEvent, type ReactNode
} from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { AlertCircleIcon, ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { mergeRefs, VisuallyHidden, useReducedMotion } from "./core";
import type { Option } from "./types";
import css from "./Field.module.css";

/** What a Field tells the control inside it, so ids and errors are wired without repeating them. */
type Wiring = { id: string; message?: string; invalid: boolean; required: boolean; disabled: boolean };
const FieldWiring = createContext<Wiring | null>(null);

export type FieldControlOptions = { id?: string; invalid?: boolean; describedBy?: string; disabled?: boolean };
export type FieldControl = {
  id?: string; disabled?: boolean;
  "aria-invalid"?: true; "aria-required"?: true; "aria-describedby"?: string;
};

/** Wires a custom control to the Field around it: spread the result on the focusable element. Own values win, and outside a Field only they count. */
export function useFieldControl(own: FieldControlOptions = {}): FieldControl {
  const field = useContext(FieldWiring);
  const described = new Set([own.describedBy, field?.message].join(" ").split(" ").filter(Boolean));
  return {
    id: own.id ?? field?.id,
    "aria-invalid": (own.invalid ?? field?.invalid) || undefined,
    "aria-required": field?.required || undefined,
    "aria-describedby": [...described].join(" ") || undefined,
    disabled: field?.disabled || own.disabled
  };
}
const useWiring = useFieldControl;

const join = (...names: (string | undefined)[]) => names.filter(Boolean).join(" ");
const asChoice = (option: Option) => typeof option === "string" ? { value: option, label: option } : option;

type MessageTone = "error" | "success" | "hint";

/** The copy as text, or null when it holds elements that must not be rebuilt on change. */
function plain(node: ReactNode): string | null {
  if (node == null || typeof node === "boolean") return "";
  if (Array.isArray(node)) {
    const parts = node.map(plain);
    return parts.includes(null) ? null : parts.join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) return node.type === Fragment ? plain(node.props.children) : null;
  return typeof node === "object" ? null : String(node);
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const glideOver = { duration: 240, easing: "cubic-bezier(.22, 1, .36, 1)" };

/** One word or digit. When it changes, the old one rolls away and the new one rolls in, and the width follows. */
function Roll({ children: text, down = false }: { children: string; down?: boolean }) {
  const frame = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const shown = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const box = frame.current, now = line.current, old = shown.current;
    shown.current = now;
    if (!box || !now || !old || old === now || !box.animate || calm()) return;
    const ghost = old.cloneNode(true) as HTMLElement;
    ghost.className = css.leaving;
    ghost.setAttribute("aria-hidden", "true");
    box.append(ghost);
    const width = (node: HTMLElement) => getComputedStyle(node).width;
    const way = down ? -1 : 1;
    box.animate([{ width: width(ghost), overflow: "clip" }, { width: width(box), overflow: "clip" }], glideOver);
    now.animate([{ opacity: 0, transform: `translateY(${70 * way}%)` }, { opacity: 1, transform: "none" }], glideOver);
    ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(${-70 * way}%)` }],
      { duration: 140, easing: "ease-out", fill: "forwards" }).onfinish = () => ghost.remove();
  }, [text]);
  return <span ref={frame} className={css.roll}><span key={text} ref={line} className={css.word}>{text}</span></span>;
}

/** Glides the outer element to the height of the inner one whenever a render changes it. Resizes pass through as they are. */
function useHeightGlide() {
  const frame = useRef<HTMLDivElement>(null);
  const flow = useRef<HTMLDivElement>(null);
  const rest = useRef<number | null>(null);
  const glide = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const box = frame.current, inner = flow.current;
    if (!box || !inner) return;
    const to = inner.offsetHeight, before = rest.current;
    if (before === to) return;
    const from = glide.current?.playState === "running" ? box.offsetHeight : before;
    rest.current = to;
    glide.current?.cancel();
    if (from === null || !box.animate || calm()) return;
    glide.current = box.animate(
      [{ height: from + "px", overflow: "clip" }, { height: to + "px", overflow: "clip" }], { ...glideOver, duration: 200 }
    );
  });
  useEffect(() => {
    const inner = flow.current;
    if (!inner || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => { rest.current = inner.offsetHeight; });
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);
  return { frame, flow };
}

/** "3 characters left" and "2 characters left" are one message with a changed word, not two messages. */
function alike(before: string, after: string) {
  const a = before.split(/\s+/), b = after.split(/\s+/);
  return a.length === b.length && a.filter((word, index) => word === b[index]).length * 2 >= a.length;
}

function Message({ id, tone, children }: { id: string; tone: MessageTone; children: ReactNode }) {
  const present = useIsPresent();
  const reduced = useReducedMotion();
  const text = plain(children);
  const blur = reduced ? "blur(0px)" : "blur(2px)";
  return (
    <motion.p id={present ? id : undefined} aria-hidden={present ? undefined : true} className={css.message}
      data-invalid={tone === "error" || undefined} data-tone={tone}
      initial={{ opacity: 0, y: reduced || tone === "hint" ? 0 : -4, filter: blur }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
      exit={{ opacity: 0, y: reduced ? 0 : 3, filter: blur, transition: { duration: reduced ? 0 : .1 } }}
      transition={{ duration: reduced ? 0 : .18, ease: [.22, 1, .36, 1] }}>
      {tone !== "hint" && (
        <HugeiconsIcon icon={tone === "error" ? AlertCircleIcon : Tick02Icon} size={14} strokeWidth={1.6} aria-hidden />
      )}
      <span>
        {text === null ? children : text.trim().split(/\s+/).map((word, index) => (
          <Fragment key={index}>{index > 0 && " "}<Roll>{word}</Roll></Fragment>
        ))}
      </span>
    </motion.p>
  );
}

function Messages({ id, tone, children }: { id: string; tone?: MessageTone; children: ReactNode }) {
  const { frame, flow } = useHeightGlide();
  const text = plain(children);
  const [shown, setShown] = useState({ tone, text, turn: 0 });
  if (shown.tone !== tone || shown.text !== text) {
    const same = shown.tone === tone && shown.text !== null && text !== null && alike(shown.text, text);
    setShown({ tone, text, turn: shown.turn + (same ? 0 : 1) });
  }
  return (
    <div ref={frame} className={css.slot}>
      <div ref={flow} className={css.flow} aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {tone && <Message key={shown.turn} id={id} tone={tone}>{children}</Message>}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Count({ id, length, max }: { id: string; length: number; max: number }) {
  const [shown, setShown] = useState({ length, down: false });
  if (shown.length !== length) setShown({ length, down: length < shown.length });
  const left = max - length;
  const near = length >= max * .9;
  const unit = Math.abs(left) === 1 ? "character" : "characters";
  const digits = String(length);
  return (
    <span className={css.count} data-state={left < 0 ? "over" : near ? "near" : undefined}>
      <VisuallyHidden id={id}>{`${length} of ${max} characters`}</VisuallyHidden>
      {/* Spoken only near the limit, so typing is not read back key by key. */}
      <VisuallyHidden aria-live="polite">{near ? left < 0 ? `${-left} ${unit} over the limit` : `${left} ${unit} left` : ""}</VisuallyHidden>
      <span aria-hidden="true" className={css.digits}>
        {/* Keyed from the right, so the ones stay the ones when the number grows a digit. */}
        {Array.from(digits, (digit, index) => <Roll key={digits.length - index} down={shown.down}>{digit}</Roll>)}/{max}
      </span>
    </span>
  );
}

/** How much the control starts with, as far as its props say. Once it is on the page its own value is read. */
function written(control: ReactNode): number {
  if (!isValidElement<{ value?: unknown; defaultValue?: unknown }>(control)) return 0;
  const text = control.props.value ?? control.props.defaultValue;
  return typeof text === "string" || typeof text === "number" ? String(text).length : 0;
}

/** Wrapper props (`className`, `style`, `data-*`…) go to the root element. */
export type FieldProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  label: ReactNode;
  /** Id of the control. Generated when left out; the kit's own controls pick it up by themselves. */
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  /** Confirms a good value, such as a free username. Takes the place of the hint; an error wins over it. */
  success?: ReactNode;
  required?: boolean;
  /** Writes "Required" or "Optional" beside the label, depending on `required`. */
  marked?: boolean;
  /** Shows a character count. The limit is soft: typing may go past it, which marks the control invalid. */
  maxLength?: number;
  /** Length to show, when it is not simply the number of characters in the control. */
  count?: number;
  disabled?: boolean;
  /** Keeps one message line free, so an error arriving never moves what is below. */
  reserved?: boolean;
  children: ReactNode;
};

export function Field({
  label, htmlFor, hint, error, success, required = false, marked = false, maxLength, count, disabled = false,
  reserved = false, children, className, onInput, ref, ...rest
}: FieldProps) {
  const generated = useId();
  const controlId = htmlFor ?? generated;
  const root = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => mergeRefs(root, ref), [ref]);
  const [typed, setTyped] = useState(() => written(children));
  const counting = maxLength !== undefined && count === undefined;

  // Read from the control itself, so it is right for controlled values, native defaults and values set from outside.
  function read() {
    const control = root.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input,textarea");
    if (control) setTyped(control.value.length);
  }
  useLayoutEffect(() => { if (counting) read(); });

  const length = count ?? typed;
  const invalid = !!error || (maxLength !== undefined && length > maxLength);
  const tone: MessageTone | undefined = error ? "error" : success ? "success" : hint ? "hint" : undefined;
  const messageId = `${controlId}-message`, countId = `${controlId}-count`;
  const message = [tone && messageId, maxLength !== undefined && countId].filter(Boolean).join(" ") || undefined;
  const wiring = useMemo(
    () => ({ id: controlId, message, invalid, required, disabled }), [controlId, message, invalid, required, disabled]
  );

  return (
    <div {...rest} ref={refs} className={join(css.field, className)} data-disabled={disabled || undefined}
      onInput={event => { onInput?.(event); if (counting) read(); }}>
      <label className={join(css.label, marked ? css.marked : undefined)} htmlFor={controlId}>
        {marked ? <span>{label}</span> : label}
        {marked && <span className={css.marker} aria-hidden={required || undefined}>{required ? "Required" : "Optional"}</span>}
      </label>
      <FieldWiring value={wiring}>{children}</FieldWiring>
      <div className={css.foot} data-reserved={reserved || undefined}>
        <Messages id={messageId} tone={tone}>{error || success || hint}</Messages>
        {maxLength !== undefined && <Count id={countId} length={length} max={maxLength} />}
      </div>
    </div>
  );
}

export type FieldFrameProps = Omit<FieldProps, "label"> & { label?: ReactNode };

/** For a control that draws its own Field when it is given a label, and otherwise belongs to the Field around it. */
export function FieldFrame({ label, children, ...rest }: FieldFrameProps) {
  return label === undefined ? <>{children}</> : <Field label={label} {...rest}>{children}</Field>;
}

export type TextInputProps = ComponentPropsWithRef<"input"> & { invalid?: boolean };

export function TextInput({ invalid, className, id, disabled, "aria-describedby": describedBy, ...rest }: TextInputProps) {
  return <input {...rest} {...useWiring({ id, invalid, describedBy, disabled })} className={join(css.control, className)} />;
}

export type TextareaProps = ComponentPropsWithRef<"textarea"> & { invalid?: boolean };

export function Textarea({ invalid, className, id, disabled, rows = 4, "aria-describedby": describedBy, ...rest }: TextareaProps) {
  return (
    <textarea {...rest} {...useWiring({ id, invalid, describedBy, disabled })} rows={rows}
      className={join(css.control, css.area, className)} />
  );
}

export type SelectProps = Omit<ComponentPropsWithRef<"select">, "children" | "multiple"> & {
  options: readonly Option[];
  invalid?: boolean;
  /** Adds an empty first option with this text. */
  placeholder?: string;
  /** Native selects have no read-only mode: this blocks changes while keeping the value fully legible. */
  readOnly?: boolean;
};

export function Select({
  options, invalid, placeholder, readOnly, disabled, className, id, "aria-describedby": describedBy, ...rest
}: SelectProps) {
  const choices = options.map(asChoice);
  const value = rest.value === undefined ? undefined : String(rest.value);
  // Without this the browser would silently show the first option for a value it does not know.
  const unlisted = value !== undefined && !choices.some(choice => choice.value === value)
    && !(value === "" && placeholder !== undefined);
  return (
    <span className={css.select}>
      <select {...rest} {...useWiring({ id, invalid, describedBy, disabled: disabled || readOnly })}
        data-readonly={readOnly || undefined} data-empty={value === "" || undefined}
        className={join(css.control, className)}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {unlisted && <option value={value}>{value}</option>}
        {choices.map(choice => <option key={choice.value} value={choice.value}>{choice.label}</option>)}
      </select>
      <HugeiconsIcon icon={ArrowDown01Icon} size={16} strokeWidth={1.6} aria-hidden />
    </span>
  );
}

/** An option that can carry something after its label, such as a count. */
export type SegmentedOption = { value: string; label: string; accessory?: ReactNode };
export type SegmentedProps = {
  value: string;
  onChange: (value: string) => void;
  options: readonly (Option | SegmentedOption)[];
  /** Accessible name of the group. */
  label: string;
  id?: string;
  disabled?: boolean;
  /** "full" shares the container's width equally; "content" is only as wide as its labels. */
  width?: "full" | "content";
  /** The pointer or focus reached an option that is not chosen yet. A good moment to start loading what it shows. */
  onOptionIntent?: (value: string) => void;
  /** The pointer or focus left that option again. */
  onOptionIntentEnd?: () => void;
  className?: string;
  "data-autofocus"?: string | boolean;
};

export function Segmented({
  value, onChange, options, label, id, disabled: ownDisabled, width = "full", onOptionIntent, onOptionIntentEnd, className,
  "data-autofocus": autofocus
}: SegmentedProps) {
  const group = useRef<HTMLDivElement>(null);
  const highlight = useId();
  const reduced = useReducedMotion();
  const { disabled, ...wiring } = useWiring({ id, disabled: ownDisabled });
  const choices: SegmentedOption[] = options.map(option => typeof option === "string" ? { value: option, label: option } : option);
  const selected = choices.findIndex(choice => choice.value === value);
  const stop = Math.max(selected, 0);

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const radios = Array.from(group.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []);
    const from = radios.indexOf(event.target as HTMLElement);
    if (from < 0) return;
    let to: number;
    switch (event.key) {
      case "ArrowRight": case "ArrowDown": to = (from + 1) % radios.length; break;
      case "ArrowLeft": case "ArrowUp": to = (from - 1 + radios.length) % radios.length; break;
      case "Home": to = 0; break;
      case "End": to = radios.length - 1; break;
      default: return;
    }
    event.preventDefault();
    if (disabled) return;
    radios[to].focus();
    if (choices[to].value !== value) onChange(choices[to].value);
  }

  const intend = (choice: SegmentedOption) => { if (!disabled && choice.value !== value) onOptionIntent?.(choice.value); };

  return (
    <div {...wiring} ref={group} role="radiogroup" aria-label={label} aria-disabled={disabled || undefined}
      className={join(css.segments, width === "content" ? css.snug : undefined, className)} onKeyDown={keys}>
      {choices.map((choice, index) => (
        <button key={choice.value} type="button" role="radio" aria-checked={index === selected}
          aria-disabled={disabled || undefined} tabIndex={index === stop ? 0 : -1} className={css.segment}
          data-autofocus={autofocus !== undefined && autofocus !== false && index === stop ? "" : undefined}
          onPointerEnter={() => intend(choice)} onFocus={() => intend(choice)}
          onPointerLeave={() => onOptionIntentEnd?.()} onBlur={() => onOptionIntentEnd?.()}
          onClick={event => {
            if (disabled) return;
            event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            if (index !== selected) onChange(choice.value);
          }}>
          {index === selected && (
            <motion.span className={css.highlight} layoutId={highlight} layoutDependency={value}
              style={{ borderRadius: 10 }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }} />
          )}
          <span>{choice.label}</span>
          {choice.accessory != null && <span className={css.accessory}>{choice.accessory}</span>}
        </button>
      ))}
    </div>
  );
}

export default Field;
