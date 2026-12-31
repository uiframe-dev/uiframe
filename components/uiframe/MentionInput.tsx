/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useImperativeHandle, useMemo, useRef, useState,
  type ChangeEvent, type KeyboardEvent, type ReactNode, type Ref
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { HashtagIcon } from "@hugeicons/core-free-icons";
import { Avatar } from "./Avatar";
import { cx, glyph, Portal, springs, useAnchored, useControllable, useDismiss, VisuallyHidden, useReducedMotion } from "./core";
import css from "./MentionInput.module.css";

export type MentionInputKind = "person" | "channel";
/** One mention inside the text. `start` and `end` are offsets into `text` and include the @ or #. */
export type MentionInputMention = { kind: MentionInputKind; id: string; label: string; start: number; end: number };
export type MentionInputValue = { text: string; mentions: MentionInputMention[] };
export type MentionInputPerson = { id: string; name: string; role?: string; avatar?: string };
export type MentionInputChannel = { id: string; name: string; description?: string; members?: number };
export type MentionInputHandle = {
  focus: () => void;
  /** Types text at the caret, on the browser's own undo stack. */
  insert: (text: string) => void;
  /** Types @ or # at the caret, for a toolbar button. */
  open: (kind: MentionInputKind) => void;
  textarea: HTMLTextAreaElement | null;
};
export type MentionInputProps = {
  /** Accessible name of the field. */
  label: string;
  value?: MentionInputValue;
  defaultValue?: MentionInputValue;
  onChange?: (value: MentionInputValue) => void;
  /** Offered after @. */
  people?: readonly MentionInputPerson[];
  /** Offered after #. */
  channels?: readonly MentionInputChannel[];
  onMention?: (mention: MentionInputMention) => void;
  /** With this set, Enter sends and Shift+Enter adds a line. */
  onSubmit?: (value: MentionInputValue) => void;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
  maxSuggestions?: number;
  /** Row under the text inside the same shell, for a send button or tools. */
  footer?: ReactNode;
  invalid?: boolean;
  disabled?: boolean;
  id?: string;
  /** Submits the text with each mention written as <@id> or <#id>. */
  name?: string;
  "aria-describedby"?: string;
  className?: string;
  ref?: Ref<MentionInputHandle>;
};

const signs: Record<MentionInputKind, string> = { person: "@", channel: "#" };
const nothing: MentionInputValue = { text: "", mentions: [] };

/** Turns a value into text for storage, "<@id>" for people and "<#id>" for channels unless `format` says otherwise. */
export function mentionInputSerialize(
  value: MentionInputValue, format = (mention: MentionInputMention) => `<${signs[mention.kind]}${mention.id}>`
): string {
  let out = "", at = 0;
  for (const mention of [...value.mentions].sort((a, b) => a.start - b.start)) {
    out += value.text.slice(at, mention.start) + format(mention);
    at = mention.end;
  }
  return out + value.text.slice(at);
}

/** Moves mentions to where an edit left them, and drops the ones it touched. */
function reconcile(before: MentionInputValue, text: string, caret: number): MentionInputMention[] {
  const old = before.text, shift = text.length - old.length;
  // The caret ends where the edit ended, which settles edits among repeated characters.
  const most = Math.min(old.length, text.length, Math.max(0, shift > 0 ? caret - shift : caret));
  let head = 0;
  while (head < most && old[head] === text[head]) head++;
  let tail = 0;
  while (tail < Math.min(old.length, text.length) - head && old[old.length - 1 - tail] === text[text.length - 1 - tail]) tail++;
  const end = old.length - tail;
  return before.mentions.flatMap(mention => {
    if (mention.end <= head) return [mention];
    if (mention.start >= end) return [{ ...mention, start: mention.start + shift, end: mention.end + shift }];
    return [];
  });
}

type Row = { id: string; kind: MentionInputKind; label: string; meta?: string; avatar?: string; members?: number };
type Trigger = { kind: MentionInputKind; at: number; query: string };
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function MentionInput({
  label, value, defaultValue = nothing, onChange, people, channels, onMention, onSubmit, placeholder, minRows = 2, maxRows = 8,
  maxSuggestions = 6, footer, invalid = false, disabled = false, id, name, "aria-describedby": describedBy, className, ref
}: MentionInputProps) {
  const auto = useId(), listId = `${auto}-list`;
  const reduced = useReducedMotion();
  const [current, setCurrent] = useControllable(value, defaultValue, onChange);
  const [trigger, setTrigger] = useState<Trigger | null>(null);
  const [active, setActive] = useState(0);
  const area = useRef<HTMLTextAreaElement>(null);
  const spot = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  // The trigger Escape closed, so the list stays away until a new one is typed.
  const quiet = useRef<number | null>(null);
  const inserting = useRef<MentionInputMention | null>(null);
  const visited = useRef(false);
  const { text, mentions } = current;

  const rows = useMemo<Row[]>(() => {
    if (!trigger) return [];
    const all: Row[] = trigger.kind === "person"
      ? (people ?? []).map(item => ({ id: item.id, kind: "person", label: item.name, meta: item.role, avatar: item.avatar }))
      : (channels ?? []).map(item => ({ id: item.id, kind: "channel", label: item.name, meta: item.description, members: item.members }));
    const term = fold(trigger.query);
    const rank = (row: Row) => {
      const name = fold(row.label);
      return name.startsWith(term) ? 0 : name.split(/[\s\-_]+/).some(word => word.startsWith(term)) ? 1 : name.includes(term) ? 2
        : row.meta && fold(row.meta).includes(term) ? 3 : -1;
    };
    return all.map(row => ({ row, at: rank(row) })).filter(item => item.at >= 0).sort((a, b) => a.at - b.at).slice(0, maxSuggestions).map(item => item.row);
  }, [trigger, people, channels, maxSuggestions]);
  // A finished sentence that merely contains an @ should not keep an empty panel on screen.
  const open = !!trigger && !disabled && (rows.length > 0 || !/\s/.test(trigger.query));
  const chosen = rows[Math.min(active, rows.length - 1)];

  function look(next: MentionInputValue, caret: number) {
    const upTo = next.text.slice(0, caret);
    const found = /(^|[\s([{"'“‘])([@#])([^\n@#]{0,40})$/.exec(upTo);
    const kind: MentionInputKind | null = !found ? null : found[2] === "@" ? "person" : "channel";
    const at = found ? caret - found[3].length - 1 : -1;
    const offered = kind === "person" ? people : kind === "channel" ? channels : undefined;
    if (!found || !kind || !offered || /^\s/.test(found[3]) || next.mentions.some(mention => mention.end > at)
      && next.mentions.some(mention => at >= mention.start && at < mention.end)) {
      quiet.current = null;
      setTrigger(null);
      return;
    }
    if (quiet.current === at) return;
    quiet.current = null;
    if (trigger?.at !== at || trigger.query !== found[3]) setActive(0);
    setTrigger({ kind, at, query: found[3] });
  }

  function type(event: ChangeEvent<HTMLTextAreaElement>) {
    const next = event.target.value, caret = event.target.selectionStart;
    const kept = reconcile(current, next, caret);
    const added = inserting.current;
    inserting.current = null;
    const result = { text: next, mentions: added ? [...kept, added].sort((a, b) => a.start - b.start) : kept };
    setCurrent(result);
    if (added) setTrigger(null); else look(result, caret);
  }

  /** Focuses the text where the caret was left, or at the end when nobody has been in it yet (browsers start at 0). */
  function enter() {
    const node = area.current;
    if (!node) return;
    const fresh = !visited.current;
    node.focus();
    if (fresh) node.setSelectionRange(node.value.length, node.value.length);
  }

  /** Types through the browser so native undo keeps working. */
  function write(words: string) {
    const node = area.current;
    if (!node) return;
    enter();
    if (document.execCommand?.("insertText", false, words)) return;
    const from = node.selectionStart, to = node.selectionEnd;
    const next = node.value.slice(0, from) + words + node.value.slice(to);
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(node, next);
    node.setSelectionRange(from + words.length, from + words.length);
    node.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function choose(row: Row) {
    const node = area.current;
    if (!node || !trigger) return;
    const words = signs[row.kind] + row.label, caret = trigger.at + 1 + trigger.query.length;
    const space = /^\s/.test(text.slice(caret)) ? "" : " ";
    const mention = { kind: row.kind, id: row.id, label: row.label, start: trigger.at, end: trigger.at + words.length };
    inserting.current = mention;
    node.focus();
    node.setSelectionRange(trigger.at, caret);
    write(words + space);
    onMention?.(mention);
  }

  useImperativeHandle(ref, () => ({
    focus: enter,
    insert: write,
    open(kind) {
      const node = area.current;
      if (!node) return;
      enter();
      const before = node.value[node.selectionStart - 1];
      quiet.current = null;
      write((before && !/\s/.test(before) ? " " : "") + signs[kind]);
    },
    get textarea() { return area.current; }
  }));

  const place = useAnchored(spot, panel, open, { gap: 6 });
  function hush() { quiet.current = trigger?.at ?? null; setTrigger(null); }
  useDismiss(open, hush, [area, panel]);
  useEffect(() => { if (open) panel.current?.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" }); }, [open, active]);

  function keys(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) return;
    const node = event.currentTarget, from = node.selectionStart, to = node.selectionEnd;
    if (open) {
      if (event.key === "Escape") { event.preventDefault(); hush(); return; }
      if (rows.length) {
        const last = rows.length - 1, at = Math.min(active, last);
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          setActive(event.key === "ArrowDown" ? (at === last ? 0 : at + 1) : at === 0 ? last : at - 1);
          return;
        }
        if ((event.key === "Enter" || event.key === "Tab") && !event.shiftKey) { event.preventDefault(); choose(rows[at]); return; }
      }
    }
    if (from === to && !event.metaKey && !event.ctrlKey && !event.altKey) {
      // A mention is one unit: one press removes it or steps over it.
      const left = mentions.find(mention => mention.end === from), right = mentions.find(mention => mention.start === from);
      if (event.key === "Backspace" && left) node.setSelectionRange(left.start, left.end);
      else if (event.key === "Delete" && right) node.setSelectionRange(right.start, right.end);
      else if (event.key === "ArrowLeft" && left && !event.shiftKey) { event.preventDefault(); node.setSelectionRange(left.start, left.start); }
      else if (event.key === "ArrowRight" && right && !event.shiftKey) { event.preventDefault(); node.setSelectionRange(right.end, right.end); }
    }
    if (event.key === "Enter" && onSubmit && !event.shiftKey) {
      event.preventDefault();
      if (text.trim()) onSubmit(current);
    }
  }

  function moved() {
    const node = area.current;
    if (!node || document.activeElement !== node) return;
    const caret = node.selectionStart;
    if (caret === node.selectionEnd) {
      const inside = mentions.find(mention => caret > mention.start && caret < mention.end);
      if (inside) {
        const edge = caret - inside.start < inside.end - caret ? inside.start : inside.end;
        node.setSelectionRange(edge, edge);
        return;
      }
    }
    if (node.value === text) look(current, caret);
  }

  // The painted copy of the text: tokens are tinted here, and the marker gives the panel its place beside the caret.
  const painted: ReactNode[] = [];
  let at = 0;
  const run = (to: number) => {
    if (trigger && trigger.at >= at && trigger.at < to) {
      painted.push(text.slice(at, trigger.at), <span key="spot" ref={spot}>{text[trigger.at]}</span>, text.slice(trigger.at + 1, to));
    } else painted.push(text.slice(at, to));
    at = to;
  };
  for (const mention of mentions) {
    run(mention.start);
    painted.push(<span key={`${mention.start}-${mention.id}`} className={css.token} data-kind={mention.kind}>{text.slice(mention.start, mention.end)}</span>);
    at = mention.end;
  }
  run(text.length);

  return (
    <div className={cx(css.root, className)} data-disabled={disabled || undefined} data-invalid={invalid || undefined}>
      <div className={css.scroll} style={{ minHeight: `calc(${minRows} * var(--line) + 18px)`, maxHeight: `calc(${maxRows} * var(--line) + 18px)` }}
        onPointerDown={event => { if (event.target === event.currentTarget) { event.preventDefault(); enter(); } }}>
        <div className={css.sheet}>
          <div className={css.paint} aria-hidden="true">{painted}{"\u200b"}</div>
          <textarea ref={area} id={id} className={css.area} value={text} placeholder={placeholder} disabled={disabled} rows={1}
            role="combobox" aria-expanded={open} aria-label={label} aria-invalid={invalid || undefined} aria-describedby={describedBy}
            aria-autocomplete="list" aria-haspopup="listbox" aria-controls={open ? listId : undefined}
            aria-activedescendant={open && chosen ? `${listId}-${chosen.id}` : undefined}
            onChange={type} onKeyDown={keys} onSelect={moved} onFocus={() => { visited.current = true; }} onBlur={() => setTrigger(null)} />
        </div>
      </div>
      {footer && <div className={css.footer}>{footer}</div>}
      <Portal>
        <AnimatePresence>
          {open && trigger && (
            <motion.div ref={panel} className={css.panel} style={place.style}
              initial={{ opacity: 0, scale: reduced ? 1 : .96 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: .1 } }} transition={reduced ? { duration: .1 } : springs.snap}
              // The text keeps its focus and caret while the list is used.
              onPointerDown={event => event.preventDefault()} onMouseDown={event => event.preventDefault()}>
              {rows.length ? (
                <div id={listId} role="listbox" aria-label={trigger.kind === "person" ? "People" : "Channels"}>
                  {rows.map((row, index) => (
                    <div key={row.id} id={`${listId}-${row.id}`} role="option" aria-selected={row === chosen} data-active={row === chosen || undefined}
                      className={css.option} onPointerMove={() => { if (index !== active) setActive(index); }} onClick={() => choose(row)}>
                      {row.kind === "person" ? <Avatar name={row.label} src={row.avatar} size="sm" decorative />
                        : <span className={css.hash}><HugeiconsIcon icon={HashtagIcon} {...glyph} /></span>}
                      <span className={css.words}>
                        <span className={css.name}>{row.label}</span>
                        {row.meta && <span className={css.meta}>{row.meta}</span>}
                      </span>
                      {row.members !== undefined && <span className={css.count}>{row.members}<VisuallyHidden> members</VisuallyHidden></span>}
                    </div>
                  ))}
                </div>
              ) : <p className={css.none}>No {trigger.kind === "person" ? "people" : "channels"} match “{trigger.query}”</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>
      <VisuallyHidden role="status">
        {open && trigger ? rows.length ? `${rows.length} ${trigger.kind === "person" ? (rows.length === 1 ? "person" : "people") : rows.length === 1 ? "channel" : "channels"}` : "No matches" : ""}
      </VisuallyHidden>
      {name && <input type="hidden" name={name} value={mentionInputSerialize(current)} disabled={disabled} />}
    </div>
  );
}

export default MentionInput;
