/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, mergeRefs, Portal, springs, useAnchored, useControllable, useDismiss, useRoving, VisuallyHidden, useReducedMotion, useIsoLayoutEffect } from "./core";
import { Field } from "./Field";
import { NumberFieldDigits } from "./NumberFieldDigits";
import css from "./MoneyInput.module.css";

export type MoneyInputProps = {
  label: ReactNode;
  /** Amount in minor units (cents for USD, yen for JPY), so it never carries a floating point error. null is empty. */
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  /** ISO 4217 code. */
  currency?: string;
  defaultCurrency?: string;
  /** The major amount carries over when the currency changes: $12.50 becomes €12.50. */
  onCurrencyChange?: (currency: string) => void;
  /** Codes offered in the menu. One code shows as plain text. */
  currencies?: readonly string[];
  /** Limits in minor units. The maximum refuses typing past it, the minimum is checked on blur. */
  min?: number;
  max?: number;
  /** Buttons that add to the amount, in major units. */
  quickAdd?: readonly number[];
  /** Arrow key distance in minor units. One major unit by default. */
  step?: number;
  /** Fixed by default so server and client print the same digits. */
  locale?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the amount in minor units. */
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

const longest = 12;

/** Everything about one currency in one locale that the field needs, read from Intl. */
function describe(locale: string, currency: string) {
  const money = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol" });
  const digits = money.resolvedOptions().maximumFractionDigits ?? 2;
  const parts = money.formatToParts(1234567.5);
  const at = parts.findIndex(part => part.type === "currency");
  const plain = new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const numberParts = new Intl.NumberFormat(locale).formatToParts(1234567.5);
  return {
    digits,
    symbol: parts[at].value,
    leads: at < parts.findIndex(part => part.type === "integer"),
    point: numberParts.find(part => part.type === "decimal")?.value ?? ".",
    whole: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
    settled: (minor: number) => plain.format(minor / 10 ** digits),
    full: (minor: number) => money.format(minor / 10 ** digits),
    short: (major: number) => new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(major)
  };
}
type Money = ReturnType<typeof describe>;

const nameOf = (locale: string, code: string) => {
  try { return new Intl.DisplayNames(locale, { type: "currency" }).of(code) ?? code; } catch { return code; }
};

/** Keeps digits and one decimal mark, written as ".". */
function clean(raw: string, money: Money) {
  let whole = "", cents: string | null = null;
  for (const char of raw) {
    if (char >= "0" && char <= "9") {
      if (cents === null) whole += char;
      else if (cents.length < money.digits) cents += char;
    } else if (char === money.point && money.digits > 0 && cents === null) cents = "";
  }
  whole = whole.replace(/^0+(?=\d)/, "");
  if (cents !== null && !whole) whole = "0";
  return { text: cents === null ? whole : `${whole}.${cents}`, tooLong: whole.length > longest };
}
function toMinor(text: string, digits: number): number | null {
  if (!text) return null;
  const [whole, cents = ""] = text.split(".");
  return Number(whole + cents.padEnd(digits, "0"));
}
function group(text: string, money: Money) {
  if (!text) return "";
  const [whole, cents] = text.split(".");
  return money.whole.format(Number(whole)) + (cents === undefined ? "" : money.point + cents);
}

export function MoneyInput({
  label, value, defaultValue = null, onChange, currency, defaultCurrency = "USD", onCurrencyChange,
  currencies = ["USD", "EUR", "GBP", "JPY", "CAD", "AUD", "CHF", "INR"], min, max, quickAdd = [10, 50, 100], step,
  locale = "en-US", hint, error, required, disabled = false, id, name, className, ref
}: MoneyInputProps) {
  const auto = useId();
  const inputId = id ?? auto, menuId = `${auto}-menu`, rangeId = `${auto}-range`;
  const reduced = useReducedMotion();
  const [amount, setAmount] = useControllable<number | null>(value, defaultValue, onChange);
  const [code, setCode] = useControllable(currency, defaultCurrency, onCurrencyChange);
  const money = useMemo(() => describe(locale, code), [locale, code]);
  const [draft, setDraft] = useState<string | null>(null);
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const [left, setLeft] = useState(false);
  const [refused, setRefused] = useState(0);
  const [spoken, setSpoken] = useState("");
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(1);

  const input = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const caret = useRef<number | null>(null);

  // A draft only counts while it still says what the value says; a value set from outside replaces it.
  const live = draft !== null && toMinor(draft, money.digits) === amount ? draft : null;
  const text = live !== null ? group(live, money) : amount === null ? "" : money.settled(amount);
  const zeros = "0".repeat(money.digits);
  const ghost = !text ? "0" + (zeros && money.point + zeros)
    : live === null || !zeros ? ""
    : live.includes(".") ? zeros.slice(live.split(".")[1].length) : money.point + zeros;

  const short = amount !== null && min !== undefined && amount < min;
  const fault = error ?? (left && short ? `Enter at least ${money.full(min!)}` : undefined);

  // Grouping moves characters around, so the caret is kept by how many digits sit before it.
  useIsoLayoutEffect(() => {
    const node = input.current;
    if (caret.current === null || !node) return;
    let seen = 0, at = 0;
    while (at < node.value.length && seen < caret.current) { if (/\d/.test(node.value[at]) || node.value[at] === money.point) seen++; at++; }
    caret.current = null;
    if (document.activeElement === node) node.setSelectionRange(at, at);
  });

  // A long amount shrinks to fit instead of scrolling out of sight.
  useIsoLayoutEffect(() => {
    const box = area.current, inner = figure.current;
    if (!box || !inner) return;
    const fit = () => setScale(old => {
      const next = Math.min(1, Math.max(.4, (box.clientWidth - 6) / Math.max(inner.offsetWidth, 1)));
      return Math.abs(old - next) < .005 ? old : next;
    });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    watch.observe(inner);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!refused) return;
    const timer = window.setTimeout(() => setRefused(0), 1200);
    return () => window.clearTimeout(timer);
  }, [refused]);

  function refuse() {
    setRefused(times => times + 1);
    setSpoken(max === undefined ? "That amount is too long" : `The maximum is ${money.full(max)}`);
    if (!reduced) figure.current?.parentElement?.animate?.(
      [{ translate: "0 0" }, { translate: "5px 0" }, { translate: "-3px 0" }, { translate: "0 0" }],
      { duration: 240, easing: "ease-out" }
    );
  }

  function type(event: ChangeEvent<HTMLInputElement>) {
    const node = event.target, kind = (event.nativeEvent as InputEvent).inputType ?? "";
    let raw = node.value, at = node.selectionStart ?? raw.length;
    // Deleting a separator means the digit next to it, or the key would seem to do nothing.
    if (raw.length === text.length - 1 && clean(raw, money).text === clean(text, money).text) {
      if (kind === "deleteContentBackward" && at > 0) { raw = raw.slice(0, at - 1) + raw.slice(at); at--; }
      else if (kind === "deleteContentForward") raw = raw.slice(0, at) + raw.slice(at + 1);
    }
    const next = clean(raw, money), minor = toMinor(next.text, money.digits);
    const keep = Array.from(raw.slice(0, at)).filter(char => /\d/.test(char) || char === money.point).length;
    if (next.tooLong || (minor !== null && max !== undefined && minor > max && minor > (amount ?? 0))) {
      caret.current = Math.max(0, keep - 1);
      refuse();
      return;
    }
    caret.current = keep;
    setDirection(0);
    setDraft(next.text);
    setLeft(false);
    if (minor !== amount) setAmount(minor);
  }

  function move(by: number, announce = false) {
    const from = amount ?? 0, floor = Math.max(0, min ?? 0);
    let next = Math.max(from + by, by < 0 ? Math.min(floor, from) : 0);
    if (max !== undefined && next > max) {
      if (announce || from >= max) { refuse(); return; }
      next = max;
    }
    if (String(Math.trunc(next / 10 ** money.digits)).length > longest) { refuse(); return; }
    if (next === from && amount !== null) return;
    setDirection(next >= from ? 1 : -1);
    setDraft(null);
    setAmount(next);
    if (announce) setSpoken(money.full(next));
  }

  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const one = step ?? 10 ** money.digits;
    if (event.key === "ArrowUp") move(event.shiftKey ? one * 10 : one);
    else if (event.key === "ArrowDown") move(event.shiftKey ? -one * 10 : -one);
    else if (event.key === "PageUp") move(one * 10);
    else if (event.key === "PageDown") move(-one * 10);
    else { if (event.key === "Enter") { setDirection(0); setDraft(null); } return; }
    event.preventDefault();
  }

  function choose(next: string) {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
    if (next === code) return;
    const target = describe(locale, next);
    setDirection(0);
    setDraft(null);
    setCode(next);
    if (amount !== null && target.digits !== money.digits) setAmount(Math.round(amount / 10 ** money.digits * 10 ** target.digits));
    setSpoken(`Currency changed to ${nameOf(locale, next)}`);
  }

  const place = useAnchored(button, menu, open, { align: "end", gap: 8 });
  useDismiss(open, reason => { setOpen(false); if (reason === "escape") button.current?.focus({ preventScroll: true }); }, [button, menu]);
  const rove = useRoving({ selector: '[role="option"]', typeahead: true });
  const placed = place.style.visibility !== "hidden";
  useEffect(() => {
    if (!open || !placed) return;
    // The list opens on the currency in use, not on whichever happens to be first.
    const list = menu.current;
    (list?.querySelector<HTMLElement>('[aria-selected="true"]') ?? list?.querySelector<HTMLElement>('[role="option"]'))?.focus({ preventScroll: true });
  }, [open, placed]);

  const range = min !== undefined && max !== undefined ? `${money.full(min)} to ${money.full(max)}`
    : max !== undefined ? `Up to ${money.full(max)}` : min !== undefined ? `From ${money.full(min)}` : "";
  const symbol = <span className={css.symbol} aria-hidden="true">{money.symbol}</span>;

  return (
    <div className={cx(css.root, className)}>
      <Field label={label} htmlFor={inputId} hint={hint} error={fault} required={required} disabled={disabled}>
        <div className={css.control} data-invalid={!!fault || undefined} data-disabled={disabled || undefined}>
          <div ref={area} className={css.area} onPointerDown={event => {
            if (event.target === input.current || disabled) return;
            event.preventDefault();
            const node = input.current;
            node?.focus();
            node?.setSelectionRange(node.value.length, node.value.length);
          }}>
            <span className={css.push}>
              <motion.span ref={figure} className={css.figure} data-empty={!text || undefined} initial={false} animate={{ scale }}
                transition={reduced ? { duration: 0 } : springs.move}>
                {money.leads && symbol}
                <span className={css.number}>
                  {live === null && text
                    ? <NumberFieldDigits text={text} direction={direction} />
                    : <span className={css.mirror} aria-hidden="true">{text || "\u200b"}</span>}
                  {ghost && <span className={css.ghost} aria-hidden="true">{ghost}</span>}
                  <input ref={mergeRefs(input, ref)} id={inputId} className={css.input} type="text" value={text} disabled={disabled}
                    inputMode={money.digits ? "decimal" : "numeric"} autoComplete="off" spellCheck={false}
                    role="spinbutton" aria-valuenow={amount === null ? undefined : amount / 10 ** money.digits}
                    aria-valuetext={amount === null ? "Empty" : `${money.full(amount)} ${code}`}
                    aria-valuemin={min === undefined ? 0 : min / 10 ** money.digits}
                    aria-valuemax={max === undefined ? undefined : max / 10 ** money.digits}
                    aria-invalid={!!fault || undefined} aria-required={required || undefined}
                    aria-describedby={cx((fault || hint) ? `${inputId}-message` : null, range && rangeId) || undefined}
                    onChange={type} onKeyDown={keys}
                    onBlur={() => { setDirection(0); setDraft(null); setLeft(true); }} />
                </span>
                {!money.leads && symbol}
              </motion.span>
            </span>
          </div>
          {currencies.length > 1 ? (
            <button ref={button} type="button" className={css.switch} disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
              aria-controls={open ? menuId : undefined} aria-label={`Currency, ${nameOf(locale, code)}`}
              onClick={() => setOpen(!open)}
              onKeyDown={event => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); } }}>
              {code}
              <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />
            </button>
          ) : <span className={css.fixed}>{code}</span>}
        </div>
      </Field>

      {(quickAdd.length > 0 || range) && (
        <div className={css.tools}>
          {quickAdd.length > 0 && (
            <div className={css.chips} role="group" aria-label="Quick add">
              {quickAdd.map(major => (
                <button key={major} type="button" className={css.chip} disabled={disabled} aria-controls={inputId}
                  aria-label={`Add ${money.short(major)}`}
                  aria-disabled={(max !== undefined && (amount ?? 0) + major * 10 ** money.digits > max) || undefined}
                  onClick={() => move(major * 10 ** money.digits, true)}>+{money.short(major)}</button>
              ))}
            </div>
          )}
          {range && <span id={rangeId} className={css.range} data-flash={refused > 0 || undefined}>{range}</span>}
        </div>
      )}

      <Portal>
        <AnimatePresence>
          {open && (
            <motion.div ref={menu} id={menuId} className={css.menu} role="listbox" aria-label="Currency" style={place.style}
              initial={{ opacity: 0, scale: reduced ? 1 : .96 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduced ? 1 : .98, transition: { duration: .1 } }} transition={reduced ? { duration: .1 } : springs.snap}
              onKeyDown={event => {
                if (event.key === "Tab") { setOpen(false); button.current?.focus({ preventScroll: true }); }
                else rove(event);
              }}>
              {currencies.map(item => (
                <div key={item} role="option" tabIndex={-1} aria-selected={item === code} className={css.option}
                  onPointerMove={event => { if (event.pointerType === "mouse" && document.activeElement !== event.currentTarget) event.currentTarget.focus({ preventScroll: true }); }}
                  onClick={() => choose(item)}
                  onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(item); } }}>
                  <span className={css.code}>{item}</span>
                  <span className={css.name}>{nameOf(locale, item)}</span>
                  <span className={css.sign} aria-hidden="true">{describe(locale, item).symbol}</span>
                  <span className={css.check}>{item === code && <HugeiconsIcon icon={Tick02Icon} {...glyph} />}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
      {name && <input type="hidden" name={name} value={amount ?? ""} disabled={disabled} />}
    </div>
  );
}

export default MoneyInput;
