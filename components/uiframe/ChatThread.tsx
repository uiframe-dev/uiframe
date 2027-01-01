/* UIFrame. MIT licence. */
"use client";

import {
  useEffect, useId, useLayoutEffect, useMemo, useRef, useState,
  type ChangeEvent, type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon, ArrowDown02Icon, ArrowUp02Icon, Attachment01Icon, Cancel01Icon, FavouriteIcon, File01Icon, Refresh01Icon,
  SmileIcon, ThumbsUpIcon, Tick02Icon, ViewIcon
} from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { cx, glyph, Portal, springs, useAnchored, useDismiss, useFocusTrap, useRoving, VisuallyHidden, useReducedMotion } from "./core";
import css from "./ChatThread.module.css";

export type ChatThreadPerson = { id: string; name: string; /** Image address. Initials show without one. */ avatar?: string };
export type ChatThreadFile = { name: string; /** Bytes. */ size?: number; href?: string; /** Preview address for a picture. */ image?: string };
export type ChatThreadMessage = {
  id: string;
  /** Id of the person who wrote it. */
  author: string;
  text: string;
  /** ISO string or epoch milliseconds. */
  at: string | number;
  /** Delivery state of the viewer's own message. */
  status?: "sending" | "sent" | "delivered" | "failed";
  files?: ChatThreadFile[];
  /** Who reacted, by reaction id. */
  reactions?: { id: string; people: string[] }[];
};
export type ChatThreadReaction = { id: string; label: string; icon: typeof Tick02Icon };
export type ChatThreadDraft = { text: string; files: File[] };

export type ChatThreadProps = {
  /** Oldest first. */
  messages: ChatThreadMessage[];
  people: ChatThreadPerson[];
  /** Id of the person looking at the thread. Their messages sit on the right. */
  viewer: string;
  /** Accessible name of the conversation. */
  label?: string;
  /** Ids of the people who are typing. */
  typing?: string[];
  /** The last message each person has read, by person id. */
  readBy?: Record<string, string>;
  /** Sends the composer's text and files. Without it the thread is read only. */
  onSend?: (draft: ChatThreadDraft) => void;
  /** Adds or removes the viewer's reaction. Without it reactions are read only. */
  onReact?: (messageId: string, reactionId: string) => void;
  onRetry?: (messageId: string) => void;
  reactions?: ChatThreadReaction[];
  placeholder?: string;
  attachments?: boolean;
  /** File types the attach button offers, as on a native file input. */
  accept?: string;
  /** Reference time for "Today" and "Yesterday", in epoch milliseconds. */
  now?: number;
  timeZone?: string;
  locale?: string;
  empty?: ReactNode;
  flush?: boolean;
  className?: string;
};

const defaultReactions: ChatThreadReaction[] = [
  { id: "like", label: "Like", icon: ThumbsUpIcon },
  { id: "love", label: "Love", icon: FavouriteIcon },
  { id: "done", label: "Done", icon: Tick02Icon },
  { id: "seen", label: "Looking", icon: ViewIcon }
];
const words = { sending: "Sending", sent: "Sent", delivered: "Delivered", failed: "Not sent" } as const;
const gap = 5 * 6e4;
const initials = (name: string) => name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
const bytes = (size: number) => size < 1024 ? `${size} B` : size < 1048576 ? `${Math.round(size / 1024)} KB` : `${(size / 1048576).toFixed(1)} MB`;
const names = (list: string[]) => list.length < 3 ? list.join(" and ") : `${list.slice(0, 2).join(", ")} and ${list.length - 2} more`;

function Face({ person, size = "md" }: { person: ChatThreadPerson; size?: "sm" | "md" }) {
  return (
    <span className={css.face} data-size={size} aria-hidden="true">
      {person.avatar ? <img src={person.avatar} alt="" /> : size === "sm" ? [...initials(person.name)][0] : initials(person.name)}
    </span>
  );
}

export function ChatThread({
  messages, people, viewer, label = "Conversation", typing = [], readBy = {}, onSend, onReact, onRetry,
  reactions = defaultReactions, placeholder = "Write a message", attachments = true, accept, now,
  timeZone = "UTC", locale = "en-US", empty = "No messages yet", flush = false, className
}: ChatThreadProps) {
  const uid = useId();
  const calm = useReducedMotion() ?? false;
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const [atEnd, setAtEnd] = useState(true);
  const [unseen, setUnseen] = useState(0);
  const personOf = (id: string): ChatThreadPerson => people.find(person => person.id === id) ?? { id, name: "Unknown" };

  const format = useMemo(() => ({
    key: new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }),
    day: new Intl.DateTimeFormat(locale, { timeZone, weekday: "long", month: "long", day: "numeric" }),
    clock: new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit" }),
    full: new Intl.DateTimeFormat(locale, { timeZone, dateStyle: "long", timeStyle: "short" })
  }), [timeZone, locale]);

  const rows = useMemo(() => messages.map((message, index) => {
    const date = new Date(message.at), day = format.key.format(date);
    const joins = (other: ChatThreadMessage | undefined) => !!other && other.author === message.author
      && format.key.format(new Date(other.at)) === day && Math.abs(new Date(other.at).getTime() - date.getTime()) < gap;
    const previous = messages[index - 1];
    return {
      message, date, day,
      opensDay: !previous || format.key.format(new Date(previous.at)) !== day,
      first: !joins(previous), last: !joins(messages[index + 1])
    };
  }), [messages, format]);
  const lastOwn = messages.findLast(message => message.author === viewer)?.id;
  const others = typing.filter(id => id !== viewer);

  const dayName = (key: string, date: Date) => now !== undefined && key === format.key.format(now) ? "Today"
    : now !== undefined && key === format.key.format(now - 864e5) ? "Yesterday" : format.day.format(date);

  function toEnd(smooth: boolean) {
    const box = scroller.current;
    if (!box) return;
    pinned.current = true;
    setUnseen(0);
    box.scrollTo({ top: box.scrollHeight, behavior: smooth && !calm ? "smooth" : "instant" });
  }
  function scrolled() {
    const box = scroller.current!;
    const near = box.scrollHeight - box.scrollTop - box.clientHeight < 32;
    pinned.current = near;
    setAtEnd(near);
    if (near) setUnseen(0);
  }

  // New messages keep the thread at the end when it already was there, or when the viewer wrote them.
  const count = useRef<number | null>(null);
  useLayoutEffect(() => {
    const before = count.current, added = messages.length - (before ?? 0);
    count.current = messages.length;
    if (before === null) { scroller.current!.dataset.ready = ""; toEnd(false); }
    else if (added > 0) {
      const own = messages[messages.length - 1].author === viewer;
      if (own || pinned.current) toEnd(true);
      else setUnseen(value => value + added);
    }
  }, [messages.length]);
  // Pictures, reactions and the typing bubble change the height after the fact.
  useEffect(() => {
    const box = scroller.current, inner = content.current;
    if (!box || !inner) return;
    const watch = new ResizeObserver(() => { if (pinned.current) box.scrollTop = box.scrollHeight; });
    watch.observe(inner);
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // A chip or Retry can leave with the change it caused. The keyboard then moves to a neighbour in that message, or to the log.
  const held = useRef<{ node: HTMLElement; article: Element; chip: number } | null>(null);
  function hold(node: HTMLElement) {
    const article = scroller.current?.contains(node) ? node.closest("[role='article']") : null;
    held.current = article && { node, article, chip: Array.from(article.querySelectorAll(`.${css.reaction}`)).indexOf(node) };
  }
  useLayoutEffect(() => {
    const lost = held.current;
    if (!lost || lost.node.isConnected) return;
    held.current = null;
    if (document.activeElement && document.activeElement !== document.body) return;
    const chips = lost.article.querySelectorAll<HTMLElement>(`.${css.reaction}:not(:disabled)`);
    const next = lost.chip < 0 ? null : chips[Math.min(lost.chip, chips.length - 1)] ?? lost.article.querySelector<HTMLElement>(`.${css.react}`);
    (next?.isConnected ? next : scroller.current)?.focus({ preventScroll: true });
  });

  return (
    <section aria-label={label} className={cx(css.root, flush && css.flush, className)}>
      <div className={css.view}>
        <motion.div ref={scroller} layoutScroll role="log" aria-label={`${label}, messages`} tabIndex={0} className={css.scroll} onScroll={scrolled}
          onFocus={event => hold(event.target)} onBlur={() => { held.current = null; }}>
          <div ref={content} className={css.content}>
            {!messages.length && <p className={css.empty}>{empty}</p>}
            <AnimatePresence initial={false}>
              {rows.map(({ message, date, day, opensDay, first, last }) => {
                const mine = message.author === viewer, person = personOf(message.author);
                const readers = people.filter(reader => reader.id !== viewer && reader.id !== message.author && readBy[reader.id] === message.id);
                const status = mine && message.status && (message.id === lastOwn || message.status === "failed" || message.status === "sending") ? message.status : null;
                const given = (message.reactions ?? []).filter(entry => entry.people.length);
                return (
                  <motion.div
                    key={message.id}
                    role="article"
                    aria-label={`${mine ? "You" : person.name}, ${format.full.format(date)}`}
                    initial={calm ? { opacity: 0 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={calm ? { duration: .12 } : { y: springs.move, opacity: { duration: .18 } }}
                  >
                    {opensDay && <div className={css.day}><span>{dayName(day, date)}</span></div>}
                    <div className={css.row} data-mine={mine || undefined} data-first={first || undefined} data-last={last || undefined}>
                      {!mine && <span className={css.gutter}>{last && <Face person={person} />}</span>}
                      <div className={css.stack}>
                        {first && (
                          <span className={css.by}>
                            {!mine && <b>{person.name}</b>}
                            <time dateTime={date.toISOString()} title={format.full.format(date)}>{format.clock.format(date)}</time>
                          </span>
                        )}
                        <div className={css.line}>
                          <div className={css.parts}>
                            {message.files?.map((file, index) => <FileChip key={index} file={file} />)}
                            {message.text && <p className={css.bubble} data-status={message.status}>{message.text}</p>}
                          </div>
                          {onReact && message.status !== "failed" && message.status !== "sending" && (
                            <Picker
                              reactions={reactions}
                              chosen={given.filter(entry => entry.people.includes(viewer)).map(entry => entry.id)}
                              align={mine ? "end" : "start"}
                              label={`React to ${mine ? "your message" : `${person.name}'s message`}`}
                              onPick={id => onReact(message.id, id)}
                            />
                          )}
                        </div>
                        {given.length > 0 && (
                          <span className={css.reactions}>
                            {given.map(entry => {
                              const kind = reactions.find(option => option.id === entry.id);
                              if (!kind) return null;
                              const own = entry.people.includes(viewer);
                              const who = names(entry.people.map(id => id === viewer ? "you" : personOf(id).name));
                              return (
                                <button key={entry.id} type="button" className={css.reaction} aria-pressed={own} disabled={!onReact}
                                  aria-label={`${kind.label}, ${entry.people.length}: ${who}`} title={who} onClick={() => onReact?.(message.id, entry.id)}>
                                  <HugeiconsIcon icon={kind.icon} {...glyph} size={13} />{entry.people.length}
                                </button>
                              );
                            })}
                          </span>
                        )}
                        {(status || readers.length > 0) && (
                          <span className={css.receipt} data-failed={status === "failed" || undefined}>
                            {status === "failed" && <HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={13} />}
                            {status && !(readers.length && status !== "failed") && words[status]}
                            {status === "failed" && onRetry && (
                              <button type="button" onClick={() => onRetry(message.id)}><HugeiconsIcon icon={Refresh01Icon} {...glyph} size={13} />Retry</button>
                            )}
                            {readers.length > 0 && (
                              <>
                                <VisuallyHidden>Read by {names(readers.map(reader => reader.name))}</VisuallyHidden>
                                {readers.map(reader => (
                                  <motion.span key={reader.id} layoutId={`${uid}-read-${reader.id}`} title={`Read by ${reader.name}`} transition={calm ? { duration: 0 } : springs.move}>
                                    <Face person={reader} size="sm" />
                                  </motion.span>
                                ))}
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {others.length > 0 && (
              <div className={css.row} data-first data-last>
                <span className={css.gutter}><Face person={personOf(others[0])} /></span>
                <span className={css.typing}>
                  <i /><i /><i />
                  <VisuallyHidden>{names(others.map(id => personOf(id).name))} {others.length === 1 ? "is" : "are"} typing</VisuallyHidden>
                </span>
              </div>
            )}
          </div>
        </motion.div>
        <AnimatePresence>
          {!atEnd && (
            <motion.div className={css.jump} initial={{ opacity: 0, y: calm ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: calm ? 0 : 8 }} transition={{ duration: calm ? 0 : .16 }}>
              <Button variant="secondary" size="sm" onClick={() => { toEnd(true); scroller.current?.focus({ preventScroll: true }); }}>
                <HugeiconsIcon icon={ArrowDown02Icon} {...glyph} />
                {unseen ? `${unseen} new ${unseen === 1 ? "message" : "messages"}` : "Latest messages"}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {onSend && <Composer placeholder={placeholder} attachments={attachments} accept={accept} onSend={onSend} />}
    </section>
  );
}

function FileChip({ file }: { file: ChatThreadFile }) {
  const inner = file.image ? <img src={file.image} alt={file.name} /> : (
    <>
      <HugeiconsIcon icon={File01Icon} {...glyph} />
      <span><b>{file.name}</b>{file.size !== undefined && <small>{bytes(file.size)}</small>}</span>
    </>
  );
  const look = file.image ? css.picture : css.file;
  return file.href ? <a href={file.href} className={look} download={file.image ? undefined : file.name}>{inner}</a> : <span className={look}>{inner}</span>;
}

function Picker({ reactions, chosen, align, label, onPick }: {
  reactions: ChatThreadReaction[]; chosen: string[]; align: "start" | "end"; label: string; onPick: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchor} type="button" className={css.react} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <HugeiconsIcon icon={SmileIcon} {...glyph} />
      </button>
      {open && <Portal><PickerMenu {...{ reactions, chosen, align, label, onPick, anchor }} onClose={() => setOpen(false)} /></Portal>}
    </>
  );
}

function PickerMenu({ reactions, chosen, align, label, onPick, anchor, onClose }: {
  reactions: ChatThreadReaction[]; chosen: string[]; align: "start" | "end"; label: string; onPick: (id: string) => void;
  anchor: React.RefObject<HTMLButtonElement | null>; onClose: () => void;
}) {
  const menu = useRef<HTMLDivElement>(null);
  const { style } = useAnchored(anchor, menu, true, { side: "top", align });
  const rove = useRoving({ selector: "[role='menuitemcheckbox']", orientation: "horizontal" });
  const placed = style.visibility !== "hidden";
  useDismiss(true, onClose, [menu, anchor]);
  // The menu cannot take focus until it has been placed and is visible.
  useFocusTrap(menu, placed);
  return (
    <div ref={menu} role="menu" aria-label={label} className={css.menu} style={style} onKeyDown={rove}>
      {reactions.map(option => (
        <button key={option.id} type="button" role="menuitemcheckbox" aria-checked={chosen.includes(option.id)} aria-label={option.label} title={option.label}
          onClick={() => { onPick(option.id); onClose(); }}>
          <HugeiconsIcon icon={option.icon} {...glyph} size={18} />
        </button>
      ))}
    </div>
  );
}

type Pending = { id: number; file: File; preview?: string };

function Composer({ placeholder, attachments, accept, onSend }: {
  placeholder: string; attachments: boolean; accept?: string; onSend: (draft: ChatThreadDraft) => void;
}) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Pending[]>([]);
  const [over, setOver] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const next = useRef(0);
  const ready = text.trim() !== "" || files.length > 0;

  // The box grows with its text; the stylesheet caps it at six lines.
  useLayoutEffect(() => {
    const box = field.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = box.scrollHeight + "px";
  }, [text]);
  const held = useRef(files);
  held.current = files;
  const forget = (list: Pending[]) => list.forEach(item => { if (item.preview) URL.revokeObjectURL(item.preview); });
  useEffect(() => () => forget(held.current), []);

  function add(list: Iterable<File>) {
    const added = Array.from(list, file => ({ id: next.current++, file, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined }));
    if (added.length) setFiles(now => [...now, ...added]);
    field.current?.focus();
  }
  function send() {
    if (!ready) return;
    onSend({ text: text.trim(), files: files.map(item => item.file) });
    forget(files);
    setText("");
    setFiles([]);
    field.current?.focus();
  }
  const drop = !attachments ? {} : {
    onDragOver: (event: DragEvent) => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); setOver(true); } },
    onDragLeave: (event: DragEvent) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); },
    onDrop: (event: DragEvent) => { event.preventDefault(); setOver(false); add(event.dataTransfer.files); }
  };

  return (
    <form className={css.composer} data-over={over || undefined} onSubmit={event => { event.preventDefault(); send(); }} {...drop}>
      {files.length > 0 && (
        <ul className={css.tray} aria-label="Attached files">
          {files.map(({ id, file, preview }) => (
            <li key={id}>
              {preview ? <img src={preview} alt="" /> : <HugeiconsIcon icon={File01Icon} {...glyph} />}
              <span><b>{file.name}</b><small>{bytes(file.size)}</small></span>
              <button type="button" aria-label={`Remove ${file.name}`} onClick={() => {
                forget(files.filter(item => item.id === id));
                setFiles(files.filter(item => item.id !== id));
                field.current?.focus();
              }}><HugeiconsIcon icon={Cancel01Icon} {...glyph} size={14} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className={css.box}>
        {attachments && (
          <>
            <input ref={picker} type="file" multiple hidden accept={accept} onChange={(event: ChangeEvent<HTMLInputElement>) => { add(event.target.files ?? []); event.target.value = ""; }} />
            <button type="button" className={css.attach} aria-label="Attach files" onClick={() => picker.current?.click()}>
              <HugeiconsIcon icon={Attachment01Icon} {...glyph} />
            </button>
          </>
        )}
        <textarea
          ref={field}
          rows={1}
          value={text}
          aria-label={placeholder}
          placeholder={placeholder}
          enterKeyHint="send"
          onChange={event => setText(event.target.value)}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); }
          }}
          onPaste={(event: ClipboardEvent) => {
            if (attachments && event.clipboardData.files.length) { event.preventDefault(); add(event.clipboardData.files); }
          }}
        />
        <button type="submit" className={css.send} aria-label="Send" aria-disabled={!ready || undefined}>
          <HugeiconsIcon icon={ArrowUp02Icon} {...glyph} strokeWidth={2} />
        </button>
      </div>
    </form>
  );
}

export default ChatThread;
