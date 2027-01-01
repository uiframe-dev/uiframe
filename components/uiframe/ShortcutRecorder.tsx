/* UIFrame. MIT licence. */
"use client";

import {
  useId, useRef, useState, useSyncExternalStore,
  type CSSProperties, type FocusEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowTurnBackwardIcon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import { Field } from "./Field";
import { Kbd, useKbdPlatform, type KbdPlatform } from "./Kbd";
import { SearchField } from "./SearchField";
import css from "./ShortcutRecorder.module.css";

export type ShortcutRecorderBinding = { shortcut: string; label: string };
export type ShortcutRecorderProps = {
  label: string;
  /** A shortcut such as "mod+shift+k". "mod" is Command on Apple devices and Ctrl elsewhere. null is empty. */
  value?: string | null;
  defaultValue?: string | null;
  /** `replaced` is the action the shortcut was taken from, so the host can unbind it. */
  onChange?: (value: string | null, details: { replaced?: ShortcutRecorderBinding }) => void;
  /** What the reset button restores. Defaults to `defaultValue`. */
  resetValue?: string | null;
  /** Shortcuts already in use. Recording one asks before taking it. */
  bindings?: readonly ShortcutRecorderBinding[];
  /** Also warns about combinations the browser usually keeps for itself. */
  warnReserved?: boolean;
  /** Asks for Command, Control or Option. Function keys never need one. */
  requireModifier?: boolean;
  platform?: "auto" | KbdPlatform;
  placeholder?: string;
  hint?: ReactNode;
  disabled?: boolean;
  id?: string;
  /** Adds a hidden input with the shortcut. */
  name?: string;
  className?: string;
};
export type ShortcutRecorderGroup = { label: string; items: readonly (ShortcutRecorderBinding & { keywords?: string })[] };
export type ShortcutRecorderListProps = {
  groups: readonly ShortcutRecorderGroup[];
  label?: string;
  searchable?: boolean;
  /** Fades the rows that do not use the modifiers being held. */
  highlightHeld?: boolean;
  platform?: "auto" | KbdPlatform;
  className?: string;
};

type Press = Pick<KeyboardEvent, "key" | "code" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">;
const order = ["mod", "meta", "ctrl", "alt", "shift"];
const printed = ["ctrl", "alt", "shift", "mod", "meta"];
const named: Record<string, string> = {
  arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", " ": "space", escape: "esc", "+": "plus"
};
const marks: Record<string, string> = {
  Comma: ",", Period: ".", Slash: "/", Backslash: "\\", Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]",
  Minus: "-", Equal: "=", Backquote: "`"
};

function heldIn(event: Press, platform: KbdPlatform): string[] {
  const held = [];
  if (platform === "mac" ? event.metaKey : event.ctrlKey) held.push("mod");
  if (platform === "mac" ? event.ctrlKey : event.metaKey) held.push(platform === "mac" ? "ctrl" : "meta");
  if (event.altKey) held.push("alt");
  if (event.shiftKey) held.push("shift");
  return held;
}
function keyIn(event: Press): string | null {
  const key = event.key.toLowerCase();
  if (["meta", "control", "alt", "shift", "altgraph", "capslock", "fn", "dead", "unidentified", "process"].includes(key) && !/^(Key|Digit)/.test(event.code)) return null;
  // Letters follow the layout people see on their keys. Shift and Option change the character, so the rest follows the key itself.
  if (/^[a-z]$/.test(key)) return key;
  const physical = /^(?:Key|Digit)(.)$/.exec(event.code)?.[1].toLowerCase() ?? marks[event.code];
  return physical ?? named[key] ?? key;
}

/** Puts a shortcut in one order, so "shift+mod+K" and "mod+shift+k" compare equal. */
export function shortcutRecorderNormalize(shortcut: string): string {
  const parts = shortcut.toLowerCase().split("+").filter(Boolean);
  return [...order.filter(part => parts.includes(part)), ...parts.filter(part => !order.includes(part))].join("+");
}
/** The parts in the order the system prints them: Control, Option, Shift, Command on a Mac. */
function partsOf(shortcut: string, platform: KbdPlatform): string[] {
  const parts = shortcutRecorderNormalize(shortcut).split("+");
  return platform === "mac" ? [...printed.filter(part => parts.includes(part)), ...parts.filter(part => !printed.includes(part))] : parts;
}
/** True when a keydown is this shortcut. Use it in the listener that runs the action. */
export function shortcutRecorderMatches(event: KeyboardEvent, shortcut: string, platform?: KbdPlatform): boolean {
  const system = platform ?? (/mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent) ? "mac" : "pc");
  const key = keyIn(event);
  return !!key && [...heldIn(event, system), key].join("+") === shortcutRecorderNormalize(shortcut);
}
/** "Shift Command K", for labels and announcements. */
export function shortcutRecorderSpoken(shortcut: string, platform: KbdPlatform = "mac"): string {
  const mac = platform === "mac";
  const words: Record<string, string> = {
    mod: mac ? "Command" : "Control", meta: mac ? "Command" : "Windows", ctrl: "Control", alt: mac ? "Option" : "Alt", shift: "Shift",
    up: "Up arrow", down: "Down arrow", left: "Left arrow", right: "Right arrow", esc: "Escape", plus: "Plus", ",": "Comma", ".": "Period",
    "/": "Slash", ";": "Semicolon", "-": "Minus", "=": "Equals"
  };
  return partsOf(shortcut, platform).map(part => words[part] ?? (part.length === 1 ? part.toUpperCase() : part[0].toUpperCase() + part.slice(1))).join(" ");
}

const reserved = new Set(["mod+w", "mod+t", "mod+n", "mod+q", "mod+c", "mod+v", "mod+x", "mod+z", "mod+a", "mod+r", "mod+l", "mod+shift+t", "mod+shift+n"]);
type Clash = { shortcut: string; binding?: ShortcutRecorderBinding };

export function ShortcutRecorder({
  label, value, defaultValue = null, onChange, resetValue = defaultValue, bindings = [], warnReserved = true, requireModifier = true,
  platform = "auto", placeholder = "Record shortcut", hint, disabled = false, id, name, className
}: ShortcutRecorderProps) {
  const auto = useId();
  const buttonId = id ?? auto, noteId = `${auto}-note`;
  const reduced = useReducedMotion();
  const system = useKbdPlatform(platform);
  const [current, setCurrent] = useControllable<string | null>(value, defaultValue);
  const [recording, setRecording] = useState(false);
  const [held, setHeld] = useState<string[]>([]);
  const [clash, setClash] = useState<Clash | null>(null);
  const [nudge, setNudge] = useState("");
  const [spoken, setSpoken] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  function put(next: string | null, replaced?: ShortcutRecorderBinding) {
    setCurrent(next);
    onChange?.(next, { replaced });
    setSpoken(next ? `${label} is now ${shortcutRecorderSpoken(next, system)}` : `${label} shortcut removed`);
  }
  function stop() { setRecording(false); setHeld([]); setNudge(""); }
  function start() {
    if (disabled) return;
    setClash(null);
    setNudge("");
    setRecording(true);
    setSpoken("Recording. Press a key combination, or Escape to cancel.");
  }
  function accept(shortcut: string) {
    stop();
    if (shortcut === (current && shortcutRecorderNormalize(current))) { setClash(null); return; }
    const binding = bindings.find(item => shortcutRecorderNormalize(item.shortcut) === shortcut);
    if (binding || (warnReserved && reserved.has(shortcut))) setClash({ shortcut, binding });
    else { setClash(null); put(shortcut); }
  }

  function down(event: ReactKeyboardEvent) {
    if (!recording) {
      if ((event.key === "Backspace" || event.key === "Delete") && current && !clash) { event.preventDefault(); put(null); }
      return;
    }
    const mods = heldIn(event, system), key = keyIn(event);
    if (event.key === "Tab" && !mods.some(part => part !== "shift")) { stop(); return; }
    event.preventDefault();
    event.stopPropagation();
    setHeld(mods);
    if (event.repeat || !key) return;
    if (!mods.length && key === "esc") { stop(); setSpoken("Recording cancelled"); return; }
    if (!mods.length && (key === "backspace" || key === "delete")) { stop(); if (current) put(null); return; }
    if (requireModifier && !mods.some(part => part !== "shift") && !/^f\d{1,2}$/.test(key)) {
      const words = system === "mac" ? "⌘, ⌥ or ⌃" : "Ctrl or Alt";
      setNudge(`Add ${words} to the key`);
      return;
    }
    accept([...mods, key].join("+"));
  }

  const settle = () => { setClash(null); button.current?.focus(); };
  const drawn = recording ? held.join("+") : clash?.shortcut ?? current ?? "";
  const changed = (current && shortcutRecorderNormalize(current)) !== (resetValue && shortcutRecorderNormalize(resetValue));
  const note = nudge || (clash && (clash.binding
    ? <><b>{shortcutRecorderShort(clash.shortcut, system)}</b> is used by <b>{clash.binding.label}</b></>
    : <><b>{shortcutRecorderShort(clash.shortcut, system)}</b> is usually kept by the browser</>));

  return (
    <div ref={root} className={cx(css.root, className)}
      onBlur={(event: FocusEvent) => { if (!root.current?.contains(event.relatedTarget as Node | null)) { stop(); setClash(null); } }}>
      <Field label={label} htmlFor={buttonId} hint={note ? undefined : hint}>
        <div className={css.control} data-state={recording ? "recording" : clash ? "clash" : undefined} data-disabled={disabled || undefined}>
          <button ref={button} type="button" id={buttonId} className={css.recorder} disabled={disabled} aria-pressed={recording}
            aria-label={`${label}, ${current ? shortcutRecorderSpoken(current, system) : "no shortcut"}`}
            aria-describedby={note ? noteId : hint ? `${buttonId}-message` : undefined}
            onClick={() => { if (recording) stop(); else start(); }} onKeyDown={down}
            onKeyUp={event => { if (recording) { event.preventDefault(); setHeld(heldIn(event, system)); } }}>
            {recording && <i className={css.dot} aria-hidden="true" />}
            {drawn
              ? <span className={css.keys} aria-hidden="true"><AnimatePresence initial={false} mode="popLayout">
                  {partsOf(drawn, system).map(part => (
                    <motion.span key={part} layout={reduced ? false : "position"} className={css.key}
                      initial={{ opacity: 0, scale: reduced ? 1 : .8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: .08 } }}
                      transition={reduced ? { duration: .1 } : springs.snap}>
                      <Kbd keys={part} platform={system} pressed={recording} />
                    </motion.span>
                  ))}
                </AnimatePresence></span>
              : <span className={css.quiet}>{recording ? "Press keys" : placeholder}</span>}
          </button>
          {recording ? <span className={css.esc} aria-hidden="true">Esc to cancel</span> : !clash && (
            <span className={css.tools}>
              {changed && resetValue && (
                <button type="button" className={css.tool} disabled={disabled} aria-label={`Reset ${label} to ${shortcutRecorderSpoken(resetValue, system)}`} title="Reset"
                  onClick={() => { button.current?.focus(); accept(shortcutRecorderNormalize(resetValue)); }}>
                  <HugeiconsIcon icon={ArrowTurnBackwardIcon} {...glyph} size={14} />
                </button>
              )}
              {current && (
                <button type="button" className={css.tool} disabled={disabled} aria-label={`Remove ${label} shortcut`} title="Remove"
                  onClick={() => { put(null); button.current?.focus(); }}>
                  <HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} />
                </button>
              )}
            </span>
          )}
        </div>
      </Field>
      <AnimatePresence initial={false}>
        {note && (
          <motion.div className={css.slot} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : .18, ease: [.22, 1, .36, 1] }}>
            <div id={noteId} className={css.note} role="status">
              <i className={css.warn} aria-hidden="true" />
              <span>{note}</span>
              {clash && (
                <span className={css.answers}>
                  <button type="button" onClick={() => { const { shortcut, binding } = clash; settle(); put(shortcut, binding); }}>Use anyway</button>
                  <button type="button" onClick={settle}>Cancel</button>
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <VisuallyHidden role="status">{spoken}</VisuallyHidden>
      {name && <input type="hidden" name={name} value={current ?? ""} disabled={disabled} />}
    </div>
  );
}

/** Compact text form: "⇧⌘K" on a Mac, "Ctrl+Shift+K" elsewhere. */
export function shortcutRecorderShort(shortcut: string, platform: KbdPlatform = "mac"): string {
  const mac: Record<string, string> = { mod: "⌘", meta: "⌘", ctrl: "⌃", alt: "⌥", shift: "⇧", up: "↑", down: "↓", left: "←", right: "→", plus: "+", enter: "↵" };
  const pc: Record<string, string> = { mod: "Ctrl", meta: "Win", up: "↑", down: "↓", left: "←", right: "→", plus: "+" };
  const words = platform === "mac" ? mac : pc;
  return partsOf(shortcut, platform).map(part => words[part] ?? part[0].toUpperCase() + part.slice(1)).join(platform === "mac" ? "" : "+");
}

// Held modifiers, shared by every list on the page.
let heldNow = "";
const modifierOf: Record<string, string> = { Meta: "meta", Control: "ctrl", Alt: "alt", Shift: "shift" };
const watchers = new Set<() => void>();
function track(event: Event) {
  const press = event instanceof KeyboardEvent ? event : null;
  // A released modifier is gone even when the event that reports it still carries its flag.
  const released = press?.type === "keyup" ? modifierOf[press.key] : undefined;
  const next = press
    ? [press.metaKey && "meta", press.ctrlKey && "ctrl", press.altKey && "alt", press.shiftKey && "shift"].filter(part => part && part !== released).join("+")
    : "";
  if (next !== heldNow) { heldNow = next; watchers.forEach(tell => tell()); }
}
function watchHeld(tell: () => void) {
  if (!watchers.size) for (const kind of ["keydown", "keyup", "blur"]) window.addEventListener(kind, track);
  watchers.add(tell);
  return () => {
    watchers.delete(tell);
    if (!watchers.size) for (const kind of ["keydown", "keyup", "blur"]) window.removeEventListener(kind, track);
  };
}
const ignore = () => () => {};
const fold = { initial: { height: 0, opacity: 0 }, animate: { height: "auto", opacity: 1 }, exit: { height: 0, opacity: 0 } };

/** A searchable sheet of shortcuts. Holding a modifier shows which of them use it. */
export function ShortcutRecorderList({
  groups, label = "Keyboard shortcuts", searchable = true, highlightHeld = true, platform = "auto", className
}: ShortcutRecorderListProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const glide = reduced ? { duration: 0 } : { ...springs.snap, opacity: { duration: .14 } };
  const system = useKbdPlatform(platform);
  const [query, setQuery] = useState("");
  const raw = useSyncExternalStore(highlightHeld ? watchHeld : ignore, () => highlightHeld ? heldNow : "", () => "");
  const [typing, setTyping] = useState(false);
  // Shift while typing in the search is just a capital letter.
  const held = typing && raw === "shift" ? [] : raw.split("+").filter(Boolean).map(part => part === (system === "mac" ? "meta" : "ctrl") ? "mod" : part);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = groups.map((group, at) => ({
    ...group, at, items: group.items.filter(item => {
      const text = `${item.label} ${item.keywords ?? ""} ${group.label} ${shortcutRecorderSpoken(item.shortcut, system)} ${shortcutRecorderShort(item.shortcut, system)}`.toLowerCase();
      return words.every(word => text.includes(word));
    })
  })).filter(group => group.items.length);
  const total = shown.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <section className={cx(css.list, className)} aria-label={label}>
      {searchable && (
        <div onFocus={() => setTyping(true)} onBlur={() => setTyping(false)}>
          <SearchField value={query} onChange={setQuery} label={`Search ${label.toLowerCase()}`} placeholder="Search shortcuts" />
        </div>
      )}
      <div className={css.groups}>
        <AnimatePresence initial={false}>
          {shown.map(group => (
            <motion.div key={group.at} className={css.group} {...fold} transition={glide}
              style={{ "--column": group.at % 2 + 1, "--row": Math.floor(group.at / 2) + 1 } as CSSProperties}>
              <h3 id={`${id}-${group.at}`} className={css.head}>{group.label}</h3>
              <ul aria-labelledby={`${id}-${group.at}`} className={css.rows}>
                <AnimatePresence initial={false}>
                  {group.items.map(item => {
                    const parts = partsOf(item.shortcut, system);
                    return (
                      <motion.li key={item.shortcut + item.label} className={css.fold} {...fold} transition={glide}>
                        <div className={css.row} data-dim={held.some(part => !parts.includes(part)) || undefined}>
                          <span>{item.label}</span>
                          <span className={css.keys}>
                            <span className={css.keys} aria-hidden="true">{parts.map(part => <Kbd key={part} keys={part} platform={system} pressed={held.includes(part)} />)}</span>
                            <VisuallyHidden>{shortcutRecorderSpoken(item.shortcut, system)}</VisuallyHidden>
                          </span>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {!total && <p className={css.none}>No shortcuts match “{query.trim()}”</p>}
      <VisuallyHidden role="status">{words.length ? `${total} ${total === 1 ? "shortcut" : "shortcuts"}` : ""}</VisuallyHidden>
    </section>
  );
}

export default ShortcutRecorder;
