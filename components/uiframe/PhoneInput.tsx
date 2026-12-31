/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, mergeRefs, Portal, springs, useAnchored, useControllable, useDismiss, VisuallyHidden, useReducedMotion, useIsoLayoutEffect } from "./core";
import { Field } from "./Field";
import css from "./PhoneInput.module.css";

export type PhoneInputCountry = {
  name: string;
  /** ISO 3166-1 alpha-2 code. */
  iso: string;
  /** Calling code without the plus. */
  dial: string;
  /** How national digits are spaced; each # is a digit. */
  pattern: string;
  /** Fewest and most national digits, without the trunk prefix. */
  min: number;
  max: number;
  /** Digit people dial before the number at home, dropped in the international form. */
  trunk: string;
};
export type PhoneInputDetails = {
  country: PhoneInputCountry;
  /** The international form for display, e.g. "+44 7400 123456". */
  formatted: string;
  /** True when the number has a length this country uses. It does not prove the number exists. */
  complete: boolean;
};
export type PhoneInputProps = {
  label: ReactNode;
  /** E.164, such as "+14155550132". Empty string when there are no digits. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, details: PhoneInputDetails) => void;
  /** ISO code used until someone picks a country or enters an international number. */
  defaultCountry?: string;
  onCountryChange?: (iso: string) => void;
  /** Limits the picker to these ISO codes. */
  countries?: readonly string[];
  /** Pinned above the full list. */
  suggested?: readonly string[];
  hint?: ReactNode;
  error?: ReactNode;
  /** Checks the length on blur and explains a number that is too short or too long. */
  validate?: boolean;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the E.164 number. */
  name?: string;
  className?: string;
  ref?: Ref<HTMLInputElement>;
};

// name | ISO | calling code | pattern | fewest-most national digits | trunk prefix
const table = `Argentina|AR|54|## ####-####|10-11|0
Australia|AU|61|### ### ###|9-9|0
Austria|AT|43|### #######|7-13|0
Bangladesh|BD|880|####-######|8-10|0
Belgium|BE|32|### ## ## ##|8-9|0
Brazil|BR|55|(##) #####-####|10-11|0
Bulgaria|BG|359|## ### ####|8-9|0
Canada|CA|1|(###) ###-####|10-10|
Chile|CL|56|# #### ####|9-9|
China|CN|86|### #### ####|10-11|0
Colombia|CO|57|### ### ####|10-10|
Croatia|HR|385|## ### ####|8-9|0
Czechia|CZ|420|### ### ###|9-9|
Denmark|DK|45|## ## ## ##|8-8|
Egypt|EG|20|### ### ####|8-10|0
Finland|FI|358|## ### ####|6-11|0
France|FR|33|# ## ## ## ##|9-9|0
Germany|DE|49|#### #######|7-11|0
Greece|GR|30|### ### ####|10-10|
Hong Kong|HK|852|#### ####|8-8|
Hungary|HU|36|## ### ####|8-9|06
Iceland|IS|354|### ####|7-9|
India|IN|91|##### #####|10-10|0
Indonesia|ID|62|###-####-####|8-12|0
Ireland|IE|353|## ### ####|7-9|0
Israel|IL|972|##-###-####|8-9|0
Italy|IT|39|### ### ####|6-11|
Japan|JP|81|##-####-####|9-10|0
Kenya|KE|254|### ######|9-9|0
Luxembourg|LU|352|### ### ###|6-11|
Malaysia|MY|60|##-### ####|8-10|0
Mexico|MX|52|### ### ####|10-10|
Morocco|MA|212|###-######|9-9|0
Netherlands|NL|31|# ########|9-9|0
New Zealand|NZ|64|## ### ####|8-10|0
Nigeria|NG|234|### ### ####|8-10|0
Norway|NO|47|### ## ###|8-8|
Pakistan|PK|92|### #######|9-10|0
Peru|PE|51|### ### ###|8-9|0
Philippines|PH|63|### ### ####|8-10|0
Poland|PL|48|### ### ###|9-9|
Portugal|PT|351|### ### ###|9-9|
Qatar|QA|974|#### ####|8-8|
Romania|RO|40|### ### ###|9-9|0
Saudi Arabia|SA|966|## ### ####|8-9|0
Singapore|SG|65|#### ####|8-8|
Slovakia|SK|421|### ### ###|9-9|0
South Africa|ZA|27|## ### ####|9-9|0
South Korea|KR|82|##-####-####|8-10|0
Spain|ES|34|### ## ## ##|9-9|
Sweden|SE|46|## ### ## ##|7-9|0
Switzerland|CH|41|## ### ## ##|9-9|0
Taiwan|TW|886|### ### ###|8-9|0
Thailand|TH|66|## ### ####|8-9|0
Türkiye|TR|90|### ### ## ##|10-10|0
Ukraine|UA|380|## ### ## ##|9-9|0
United Arab Emirates|AE|971|## ### ####|8-9|0
United Kingdom|GB|44|#### ######|9-10|0
United States|US|1|(###) ###-####|10-10|
Vietnam|VN|84|### ### ###|9-10|0`;

/** The built-in countries, in alphabetical order. */
export const phoneInputCountries: readonly PhoneInputCountry[] = table.split("\n").map(line => {
  const [name, iso, dial, pattern, range, trunk] = line.split("|");
  const [min, max] = range.split("-").map(Number);
  return { name, iso, dial, pattern, min, max, trunk };
});

// +1 is shared, so Canadian numbers are told apart by area code.
const canada = new Set("204 226 236 249 250 257 263 289 306 343 354 365 367 368 382 403 416 418 428 431 437 438 450 468 474 506 514 519 548 579 581 584 587 604 613 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905 942".split(" "));

const digitsOf = (text: string) => text.replace(/\D/g, "");

/** Drops the trunk prefix people type at home. */
function national(country: PhoneInputCountry, digits: string) {
  return country.trunk && digits.startsWith(country.trunk) ? digits.slice(country.trunk.length) : digits;
}
function space(country: PhoneInputCountry, digits: string): string {
  const core = national(country, digits), lead = digits.slice(0, digits.length - core.length);
  const room = digitsOf(country.pattern.replace(/#/g, "0")).length;
  if (core.length > room) {
    // Longer than the pattern: keep the spacing for what it covers and let the rest follow on.
    return core.length > country.max ? lead + core : lead + space(country, core.slice(0, room)) + core.slice(room);
  }
  let out = "", used = 0;
  for (const mark of country.pattern) {
    if (used >= core.length) break;
    out += mark === "#" ? core[used++] : mark;
  }
  return lead + out;
}

/** Reads "+44 (0)7400 123456" or "0044 7400…" into a country and its national digits. Null when no calling code matches. */
export function phoneInputParse(text: string, pool: readonly PhoneInputCountry[] = phoneInputCountries, near?: string) {
  const trimmed = text.trim();
  const digits = trimmed.startsWith("+") ? digitsOf(trimmed) : trimmed.startsWith("00") ? digitsOf(trimmed).slice(2) : "";
  if (!digits) return null;
  const found = pool.filter(country => digits.startsWith(country.dial)).sort((a, b) => b.dial.length - a.dial.length);
  if (!found.length) return null;
  const rest = digits.slice(found[0].dial.length), rivals = found.filter(country => country.dial === found[0].dial);
  const country = (rest.length >= 3 && rivals.find(item => item.iso === (canada.has(rest.slice(0, 3)) ? "CA" : "US")))
    || rivals.find(item => item.iso === near) || rivals.find(item => item.iso === "US") || rivals[0];
  return { country, digits: national(country, rest) };
}

/** Formats an E.164 number for display; returns the input unchanged when it cannot be read. */
export function phoneInputFormat(e164: string): string {
  const read = phoneInputParse(e164);
  return read ? `+${read.country.dial} ${space(read.country, read.digits)}` : e164;
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function PhoneInput({
  label, value, defaultValue = "", onChange, defaultCountry = "US", onCountryChange, countries, suggested = ["US", "CA", "GB"],
  hint, error, validate = true, required, disabled = false, id, name, className, ref
}: PhoneInputProps) {
  const auto = useId();
  const inputId = id ?? auto, listId = `${auto}-list`;
  const reduced = useReducedMotion();
  const pool = useMemo(() => {
    const some = countries && phoneInputCountries.filter(country => countries.includes(country.iso));
    return some?.length ? some : phoneInputCountries;
  }, [countries]);
  const international = (country: PhoneInputCountry, digits: string) => {
    const core = national(country, digits);
    return core ? `+${country.dial}${core}` : "";
  };
  const home = pool.find(country => country.iso === defaultCountry) ?? pool[0];
  const [held, setHeld] = useState(() => phoneInputParse(value ?? defaultValue, pool, defaultCountry) ?? { country: home, digits: "" });
  const [e164, setE164] = useControllable(value, defaultValue);
  // The digits as typed stay on screen as long as they mean the same number as the value.
  const now = e164 === international(held.country, held.digits) ? held
    : phoneInputParse(e164, pool, held.country.iso) ?? { country: held.country, digits: "" };
  const { country, digits } = now;
  const text = space(country, digits);
  const core = national(country, digits);
  const complete = core.length >= country.min && core.length <= country.max;

  const [left, setLeft] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [spoken, setSpoken] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const caret = useRef<number | null>(null);

  const problem = !validate || !left || !core || complete ? undefined
    : core.length < country.min ? `This number is too short for ${country.name}` : `This number is too long for ${country.name}`;
  const fault = error ?? problem;

  useIsoLayoutEffect(() => {
    const node = input.current;
    if (caret.current === null || !node) return;
    let seen = 0, at = 0;
    while (at < node.value.length && seen < caret.current) { if (/\d/.test(node.value[at])) seen++; at++; }
    caret.current = null;
    if (document.activeElement === node) node.setSelectionRange(at, at);
  });

  function put(next: { country: PhoneInputCountry; digits: string }) {
    const full = international(next.country, next.digits), size = national(next.country, next.digits).length;
    setHeld(next);
    if (next.country.iso !== country.iso) onCountryChange?.(next.country.iso);
    if (full === e164 && next.country.iso === country.iso) return;
    setE164(full);
    onChange?.(full, {
      country: next.country, formatted: full && phoneInputDisplay(next.country, next.digits),
      complete: size >= next.country.min && size <= next.country.max
    });
  }
  const phoneInputDisplay = (where: PhoneInputCountry, some: string) => `+${where.dial} ${space(where, national(where, some))}`;

  function type(event: ChangeEvent<HTMLInputElement>) {
    const node = event.target, kind = (event.nativeEvent as InputEvent).inputType ?? "";
    let raw = node.value, at = node.selectionStart ?? raw.length;
    if (raw.trim() === "+") { caret.current = 0; show("+"); return; }
    if (/^\s*(\+|00\d{6})/.test(raw)) {
      const read = phoneInputParse(raw, pool, country.iso);
      if (read) {
        caret.current = read.digits.length;
        setLeft(false);
        if (read.country.iso !== country.iso) setSpoken(`Country changed to ${read.country.name}`);
        put({ country: read.country, digits: read.digits.slice(0, 15) });
        return;
      }
    }
    // Deleting a separator means the digit next to it.
    if (raw.length === text.length - 1 && digitsOf(raw) === digits) {
      if (kind === "deleteContentBackward" && at > 0) {
        while (at > 0 && !/\d/.test(raw[at - 1])) at--;
        raw = raw.slice(0, Math.max(0, at - 1)) + raw.slice(at);
        at = Math.max(0, at - 1);
      } else if (kind === "deleteContentForward") raw = raw.slice(0, at) + raw.slice(at).replace(/\d/, "");
    }
    caret.current = digitsOf(raw.slice(0, at)).length;
    setLeft(false);
    // E.164 allows fifteen digits in total, calling code included.
    put({ country, digits: digitsOf(raw).slice(0, 15 - country.dial.length + country.trunk.length) });
  }

  // ---- country picker
  const { rows, heads } = useMemo(() => {
    const term = plain(query.trim()), code = term.replace(/^\+/, "");
    if (!term || term === "+") {
      const top = suggested.flatMap(iso => pool.find(item => item.iso === iso) ?? []);
      const rest = pool.filter(item => !top.includes(item));
      return top.length && rest.length
        ? { rows: [...top, ...rest], heads: { 0: "Suggested", [top.length]: "All countries" } as Record<number, string> }
        : { rows: [...pool], heads: {} as Record<number, string> };
    }
    const rank = (item: PhoneInputCountry) => {
      const label = plain(item.name);
      if (/^\d+$/.test(code)) return item.dial === code ? 0 : item.dial.startsWith(code) ? 1 : -1;
      if (label.startsWith(term)) return 0;
      if (item.iso.toLowerCase() === term) return 1;
      return label.split(" ").some(word => word.startsWith(term)) ? 2 : label.includes(term) ? 3 : -1;
    };
    const ranked = pool.map(item => ({ item, score: rank(item) })).filter(row => row.score >= 0).sort((a, b) => a.score - b.score);
    return { rows: ranked.map(row => row.item), heads: {} as Record<number, string> };
  }, [query, pool, suggested]);

  const place = useAnchored(shell, panel, open, { gap: 6 });
  const placed = place.style.visibility !== "hidden";
  function show(start = "") {
    if (disabled) return;
    setQuery(start);
    const at = start ? 0 : Math.max(0, [...suggested.flatMap(iso => pool.find(item => item.iso === iso) ?? []), ...pool.filter(item => !suggested.includes(item.iso))].indexOf(country));
    setActive(at);
    setOpen(true);
  }
  function hide(back?: "button" | "number") {
    setOpen(false);
    (back === "number" ? input : back === "button" ? button : null)?.current?.focus({ preventScroll: true });
  }
  useDismiss(open, reason => hide(reason === "escape" ? "button" : undefined), [button, panel]);
  useEffect(() => { if (open && placed) search.current?.focus({ preventScroll: true }); }, [open, placed]);
  useEffect(() => {
    if (open) list.current?.querySelector('[data-active]')?.scrollIntoView({ block: "nearest" });
  }, [open, active, query]);

  function pick(next: PhoneInputCountry) {
    put({ country: next, digits: core });
    if (next.iso !== country.iso) setSpoken(`${next.name}, plus ${next.dial}`);
    setLeft(false);
    hide("number");
  }
  function keys(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    const last = rows.length - 1;
    switch (event.key) {
      case "ArrowDown": setActive(active >= last ? 0 : active + 1); break;
      case "ArrowUp": setActive(active <= 0 ? last : active - 1); break;
      case "PageDown": setActive(Math.min(last, active + 6)); break;
      case "PageUp": setActive(Math.max(0, active - 6)); break;
      case "Home": if (query) return; setActive(0); break;
      case "End": if (query) return; setActive(last); break;
      case "Enter": if (rows[active]) pick(rows[active]); break;
      case "Tab": hide("button"); return;
      default: return;
    }
    event.preventDefault();
  }

  return (
    <div className={cx(css.root, className)}>
      <Field label={label} htmlFor={inputId} hint={hint} error={fault} required={required}>
        <div ref={shell} className={css.control} data-invalid={!!fault || undefined} data-disabled={disabled || undefined}>
          <button ref={button} type="button" className={css.country} disabled={disabled} aria-haspopup="listbox" aria-expanded={open}
            aria-label={`Country, ${country.name} +${country.dial}`}
            onClick={() => open ? hide("button") : show()}
            onKeyDown={event => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); show(); }
              else if (/^\p{L}$/u.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); show(event.key); }
            }}>
            <span className={css.iso} aria-hidden="true">{country.iso}</span>
            <span className={css.dial}>+{country.dial}</span>
            <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} size={14} className={css.chevron} />
          </button>
          <span className={css.wrap} data-done={(complete && !fault) || undefined}>
            {/* The rest of an example number waits behind the caret and is used up as people type. */}
            <span className={css.guide} aria-hidden="true">
              <span>{text}</span>{space(country, core + "5550123456789".slice(0, Math.max(0, digitsOf(country.pattern.replace(/#/g, "0")).length - core.length))).slice(space(country, core).length)}
            </span>
            <input ref={mergeRefs(input, ref)} id={inputId} className={css.input} type="tel" inputMode="tel" autoComplete="tel"
              value={text} disabled={disabled} required={required} aria-invalid={!!fault || undefined}
              aria-describedby={fault || hint ? `${inputId}-message` : undefined}
              onChange={type} onBlur={() => setLeft(true)} />
            <AnimatePresence initial={false}>
              {complete && !fault && (
                <motion.span className={css.done} initial={{ opacity: 0, scale: reduced ? 1 : .6 }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }} transition={reduced ? { duration: .1 } : springs.snap}>
                  <HugeiconsIcon icon={Tick02Icon} {...glyph} />
                </motion.span>
              )}
            </AnimatePresence>
          </span>
        </div>
      </Field>

      <Portal>
        <AnimatePresence>
          {open && (
            <motion.div ref={panel} className={css.panel} style={place.style}
              initial={{ opacity: 0, scale: reduced ? 1 : .97 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduced ? 1 : .98, transition: { duration: .1 } }} transition={reduced ? { duration: .1 } : springs.snap}>
              <div className={css.search}>
                <HugeiconsIcon icon={Search01Icon} {...glyph} />
                <input ref={search} value={query} placeholder="Country or code" autoComplete="off" spellCheck={false}
                  role="combobox" aria-label="Search countries" aria-expanded="true" aria-controls={listId} aria-autocomplete="list"
                  aria-activedescendant={rows[active] ? `${listId}-${rows[active].iso}` : undefined}
                  onChange={event => { setQuery(event.target.value); setActive(0); }} onKeyDown={keys} />
              </div>
              <div ref={list} className={css.scroll}>
                <div id={listId} role="listbox" aria-label="Countries">
                  {rows.map((item, index) => (
                    <div key={item.iso} role="presentation">
                      {heads[index] && <div className={css.head} role="presentation">{heads[index]}</div>}
                      <div id={`${listId}-${item.iso}`} role="option" aria-selected={item.iso === country.iso}
                        className={css.option} data-active={index === active || undefined}
                        onPointerMove={() => { if (index !== active) setActive(index); }}
                        onPointerDown={event => { if (event.pointerType === "mouse") event.preventDefault(); }}
                        onClick={() => pick(item)}>
                        <span className={css.iso} aria-hidden="true">{item.iso}</span>
                        <span className={css.name}>{item.name}</span>
                        <span className={css.code}>+{item.dial}</span>
                        <span className={css.check}>{item.iso === country.iso && <HugeiconsIcon icon={Tick02Icon} {...glyph} />}</span>
                      </div>
                    </div>
                  ))}
                </div>
                {!rows.length && <p className={css.none}>No country matches “{query.trim()}”</p>}
              </div>
              <VisuallyHidden role="status">{query.trim() ? `${rows.length} ${rows.length === 1 ? "country" : "countries"}` : ""}</VisuallyHidden>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
      {name && <input type="hidden" name={name} value={e164} disabled={disabled} />}
    </div>
  );
}

export default PhoneInput;
