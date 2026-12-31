/* UIFrame. MIT licence. */
"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, CookieIcon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { Switch } from "./Switch";
import { cx, glyph, springs, useControllable, useReducedMotion } from "./core";
import css from "./CookieConsent.module.css";

export type CookieConsentCategory = {
  id: string;
  label: string;
  description?: string;
  /** Always on, shown without a switch. */
  required?: boolean;
  /** Starting position of the switch. Leave it off unless the law that applies to you allows otherwise. */
  defaultOn?: boolean;
};
/** Category id to allowed. */
export type CookieConsentValue = Record<string, boolean>;
export type CookieConsentAction = "accept" | "reject" | "save" | "reset";
export type CookieConsentLabels = {
  message: ReactNode; customize: string; accept: string; reject: string; save: string;
  title: string; description: ReactNode; always: string; reopen: string; close: string;
};
export type CookieConsentHandle = { openPreferences: () => void; closePreferences: () => void; reset: () => void };
export type CookieConsentProps = {
  categories?: readonly CookieConsentCategory[];
  /** The saved choice. Null means nobody has decided yet. The host stores it and loads optional scripts from it. */
  value?: CookieConsentValue | null;
  defaultValue?: CookieConsentValue | null;
  onChange?: (value: CookieConsentValue | null, action: CookieConsentAction) => void;
  onAccept?: () => void;
  onReject?: () => void;
  onSave?: (value: CookieConsentValue) => void;
  /** Remembers the choice in this browser under this key. Read it at startup with `readCookieConsent`. Ignored when `value` is given. */
  rememberAs?: string;
  /** Change it when the categories or the policy change: a choice saved for another version is asked again. */
  version?: string;
  preferencesOpen?: boolean;
  defaultPreferencesOpen?: boolean;
  onPreferencesOpenChange?: (open: boolean) => void;
  policy?: { label: string; href: string };
  position?: "bottom" | "bottom-left" | "bottom-right";
  /** Keeps a small button after a choice, so it can be changed as easily as it was made. */
  reopenable?: boolean;
  /** Fills the nearest positioned ancestor instead of the window. */
  contained?: boolean;
  labels?: Partial<CookieConsentLabels>;
  className?: string;
  ref?: Ref<CookieConsentHandle>;
};

export const cookieConsentCategories: readonly CookieConsentCategory[] = [
  { id: "necessary", label: "Strictly necessary", description: "Sign-in, security and saving this choice.", required: true },
  { id: "preferences", label: "Preferences", description: "Remembers settings such as language and layout." },
  { id: "analytics", label: "Analytics", description: "Shows which pages are used, so they can be improved." },
  { id: "marketing", label: "Marketing", description: "Measures campaigns and tailors offers." }
];

const words: CookieConsentLabels = {
  message: "We use cookies to keep the site working. With your permission we also use optional ones.",
  customize: "Customize", accept: "Accept all", reject: "Reject all", save: "Save choices",
  title: "Cookie preferences", description: "Choose which optional cookies to allow. You can change this at any time.",
  always: "Always on", reopen: "Cookie preferences", close: "Close without saving"
};

type Mode = "bar" | "panel" | "chip";

const stored = (key: string) => `uf-cookie-consent:${key}`;
/** The remembered choice, or null when there is none, it belongs to another version, or storage is not available. Safe on the server. */
export function readCookieConsent(key: string, version = "1"): { value: CookieConsentValue; version: string; updatedAt: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = JSON.parse(window.localStorage.getItem(stored(key)) ?? "null");
    return saved && saved.version === version && saved.value && typeof saved.value === "object" ? saved : null;
  } catch { return null; }
}

/** One face of the surface. It keeps its own final width, reports its height, and stops taking input once it leaves. */
function Face({ width, onHeight, calm, children }: { width: number; onHeight: (height: number) => void; calm: boolean; children: ReactNode }) {
  const node = useRef<HTMLDivElement>(null);
  const present = useIsPresent();
  useLayoutEffect(() => {
    const box = node.current;
    if (!box || !present) return;
    const read = () => onHeight(box.offsetHeight);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box);
    return () => watch.disconnect();
  }, [onHeight, present]);
  return (
    <motion.div ref={node} className={css.face} style={{ width }} inert={!present || undefined}
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .18, delay: calm ? 0 : .06 } }}
      exit={{ opacity: 0, transition: { duration: .1 } }}>{children}</motion.div>
  );
}

/** A neutral consent surface: a bar that grows into preferences and folds into a reopen button. It loads nothing and
 *  stores nothing; every choice goes to the callbacks. */
export function CookieConsent({
  categories = cookieConsentCategories, value, defaultValue = null, onChange, onAccept, onReject, onSave, rememberAs, version = "1",
  preferencesOpen, defaultPreferencesOpen = false, onPreferencesOpenChange, policy, position = "bottom",
  reopenable = true, contained = false, labels, className, ref
}: CookieConsentProps) {
  const calm = !!useReducedMotion();
  const id = useId();
  const say = { ...words, ...labels };
  const [choice, setInner] = useControllable<CookieConsentValue | null>(value, defaultValue);
  const [panel, setPanel] = useControllable(preferencesOpen, defaultPreferencesOpen, onPreferencesOpenChange);
  const start = useCallback((from: CookieConsentValue | null) => Object.fromEntries(categories.map(category =>
    [category.id, category.required || (from?.[category.id] ?? category.defaultOn ?? false)])), [categories]);
  const [draft, setDraft] = useState<CookieConsentValue>(() => start(choice));
  const layer = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  const [height, setHeight] = useState(0);
  // With a remembered choice nothing shows until it is read, so a visitor who decided never sees the bar flash.
  const remembers = !!rememberAs && value === undefined;
  const [ready, setReady] = useState(!remembers);
  useLayoutEffect(() => {
    if (!remembers || !rememberAs) { setReady(true); return; }
    const saved = readCookieConsent(rememberAs, version);
    if (saved) setInner(saved.value);
    setReady(true);
  }, [remembers, rememberAs, version]);
  function remember(next: CookieConsentValue | null) {
    if (!remembers || !rememberAs) return;
    try {
      if (next) window.localStorage.setItem(stored(rememberAs), JSON.stringify({ value: next, version, updatedAt: new Date().toISOString() }));
      else window.localStorage.removeItem(stored(rememberAs));
    } catch { /* storage can be blocked */ }
  }
  const mode: Mode | null = panel ? "panel" : choice === null ? "bar" : reopenable ? "chip" : null;

  useLayoutEffect(() => {
    const node = layer.current;
    if (!node) return;
    const read = () => setRoom(node.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);

  // Focus moves only after the visitor acted, never because the bar appeared on its own.
  const acted = useRef(false);
  useEffect(() => {
    if (!acted.current) return;
    acted.current = false;
    layer.current?.querySelector<HTMLElement>(`[data-land="${mode}"]`)?.focus({ preventScroll: true });
  }, [mode]);
  // Each opening starts from what is saved, not from a draft that was closed without saving.
  useEffect(() => { if (panel) setDraft(start(choice)); }, [panel]);

  function openPreferences() { acted.current = true; setPanel(true); }
  function closePreferences() { acted.current = true; setPanel(false); }
  function decide(action: "accept" | "reject" | "save") {
    const next = action === "save" ? draft
      : Object.fromEntries(categories.map(category => [category.id, action === "accept" || !!category.required]));
    acted.current = true;
    setInner(next);
    remember(next);
    if (panel) setPanel(false);
    onChange?.(next, action);
    if (action === "accept") onAccept?.(); else if (action === "reject") onReject?.(); else onSave?.(next);
  }
  function reset() { setInner(null); remember(null); if (panel) setPanel(false); onChange?.(null, "reset"); }
  useImperativeHandle(ref, () => ({ openPreferences, closePreferences, reset }));

  const width = mode === "chip" ? 46 : Math.min(room, mode === "panel" ? 420 : 680);
  const x = position === "bottom-right" ? room - width : position === "bottom-left" || mode === "chip" ? 0 : (room - width) / 2;
  const stacked = mode === "bar" && width < 600;
  const link = policy && <a className={css.policy} href={policy.href}>{policy.label}</a>;
  const optional = categories.filter(category => !category.required);
  const allowed = optional.filter(category => draft[category.id]).length;

  return (
    <div ref={layer} className={cx(css.layer, contained && css.contained, className)}>
      <AnimatePresence>
        {mode && ready && room > 0 && (
          <motion.div key="surface" className={css.surface} style={{ borderRadius: mode === "chip" ? 23 : 20 }}
            initial={{ opacity: 0, y: calm ? 0 : 20, x, width, height: height || "auto" }}
            animate={{ opacity: 1, y: 0, x, width, height: height || "auto" }}
            exit={{ opacity: 0, y: calm ? 0 : 12 }}
            transition={calm ? { duration: 0, opacity: { duration: .12 } } : { ...springs.settle, opacity: { duration: .18 } }}>
            <AnimatePresence initial={false}>
              {mode === "bar" && (
                <Face key="bar" width={width} onHeight={setHeight} calm={calm}>
                  <div className={css.bar} role="dialog" aria-label={say.title} aria-describedby={id + "message"} data-stacked={stacked || undefined}>
                    <p className={css.message} id={id + "message"}>{say.message}{link && <> {link}</>}</p>
                    <div className={css.actions}>
                      <Button size="sm" variant="ghost" data-land="bar" onClick={openPreferences}>{say.customize}</Button>
                      <Button size="sm" variant="secondary" onClick={() => decide("reject")}>{say.reject}</Button>
                      <Button size="sm" variant="secondary" onClick={() => decide("accept")}>{say.accept}</Button>
                    </div>
                  </div>
                </Face>
              )}
              {mode === "panel" && (
                <Face key="panel" width={width} onHeight={setHeight} calm={calm}>
                  <div className={css.panel} role="dialog" aria-labelledby={id + "title"} aria-describedby={id + "about"}
                    onKeyDown={event => {
                      if (event.key !== "Escape") return;
                      event.preventDefault();
                      event.stopPropagation();
                      closePreferences();
                    }}>
                    <div className={css.head}>
                      <h2 className={css.title} id={id + "title"} tabIndex={-1} data-land="panel">{say.title}</h2>
                      <button type="button" className={css.close} aria-label={say.close} onClick={closePreferences}>
                        <HugeiconsIcon icon={Cancel01Icon} {...glyph} />
                      </button>
                    </div>
                    <p className={css.about} id={id + "about"}>{say.description}{link && <> {link}</>}</p>
                    <ul className={css.list}>
                      {categories.map(category => (
                        <li key={category.id} className={css.row}>
                          {category.required ? (
                            <div className={css.fixed}>
                              <div className={css.name}>{category.label}<span className={css.always}>{say.always}</span></div>
                              {category.description && <div className={css.hint}>{category.description}</div>}
                            </div>
                          ) : (
                            <Switch side="end" label={category.label} description={category.description} checked={!!draft[category.id]}
                              onChange={on => setDraft(now => ({ ...now, [category.id]: on }))} />
                          )}
                        </li>
                      ))}
                    </ul>
                    <div className={css.foot}>
                      <Button size="sm" variant="secondary" onClick={() => decide("reject")}>{say.reject}</Button>
                      <Button size="sm" variant="secondary" onClick={() => decide("accept")}>{say.accept}</Button>
                      <Button size="sm" className={css.save} aria-describedby={id + "count"} onClick={() => decide("save")}>{say.save}</Button>
                    </div>
                    <span id={id + "count"} hidden>{allowed} of {optional.length} optional categories allowed</span>
                  </div>
                </Face>
              )}
              {mode === "chip" && (
                <Face key="chip" width={46} onHeight={setHeight} calm={calm}>
                  <button type="button" className={css.chip} data-land="chip" aria-label={say.reopen} aria-haspopup="dialog" onClick={openPreferences}>
                    <HugeiconsIcon icon={CookieIcon} {...glyph} size={20} />
                  </button>
                </Face>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default CookieConsent;
