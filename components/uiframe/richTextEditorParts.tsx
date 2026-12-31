/* UIFrame. MIT licence. */
"use client";

// The two layers that float over the text: the formatting bar, which turns into a link field, and the block menu.
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight01Icon, Heading01Icon, Heading02Icon, Heading03Icon, LeftToRightListBulletIcon, LeftToRightListNumberIcon, Link01Icon,
  MinusSignIcon, ParagraphIcon, QuoteDownIcon, Redo02Icon, SourceCodeIcon, SourceCodeSquareIcon, TextBoldIcon, TextItalicIcon,
  TextStrikethroughIcon, Tick02Icon, Undo02Icon, Unlink01Icon
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cx, glyph, springs, useDismiss, useRoving, useReducedMotion } from "./core";
import { richTextEditorUrl } from "./richTextEditorFormat";
import css from "./RichTextEditor.module.css";

export type Command =
  | "undo" | "redo" | "bold" | "italic" | "strike" | "code" | "link"
  | "text" | "h1" | "h2" | "h3" | "bullets" | "numbers" | "quote" | "pre" | "rule";
export type Tool = { command: Command; name: string; icon: typeof TextBoldIcon; keys?: string; aria?: string };

const tool: Record<Exclude<Command, "text" | "rule">, Tool> = {
  undo: { command: "undo", name: "Undo", icon: Undo02Icon, keys: "mod Z", aria: "Z" },
  redo: { command: "redo", name: "Redo", icon: Redo02Icon, keys: "mod shift Z", aria: "Shift+Z" },
  bold: { command: "bold", name: "Bold", icon: TextBoldIcon, keys: "mod B", aria: "B" },
  italic: { command: "italic", name: "Italic", icon: TextItalicIcon, keys: "mod I", aria: "I" },
  strike: { command: "strike", name: "Strikethrough", icon: TextStrikethroughIcon, keys: "mod shift X", aria: "Shift+X" },
  code: { command: "code", name: "Code", icon: SourceCodeIcon, keys: "mod E", aria: "E" },
  link: { command: "link", name: "Link", icon: Link01Icon, keys: "mod K", aria: "K" },
  h1: { command: "h1", name: "Heading 1", icon: Heading01Icon, keys: "mod alt 1", aria: "Alt+1" },
  h2: { command: "h2", name: "Heading 2", icon: Heading02Icon, keys: "mod alt 2", aria: "Alt+2" },
  h3: { command: "h3", name: "Heading 3", icon: Heading03Icon, keys: "mod alt 3", aria: "Alt+3" },
  bullets: { command: "bullets", name: "Bulleted list", icon: LeftToRightListBulletIcon, keys: "mod shift 8", aria: "Shift+8" },
  numbers: { command: "numbers", name: "Numbered list", icon: LeftToRightListNumberIcon, keys: "mod shift 7", aria: "Shift+7" },
  quote: { command: "quote", name: "Quote", icon: QuoteDownIcon, keys: "mod shift 9", aria: "Shift+9" },
  pre: { command: "pre", name: "Code block", icon: SourceCodeSquareIcon, keys: "mod alt C", aria: "Alt+C" }
};
const inlineTools = [tool.bold, tool.italic, tool.strike, tool.code, tool.link];
/** Everything, for the bar that stays above the text. */
export const fixedTools: Tool[][] = [
  [tool.undo, tool.redo], [tool.h1, tool.h2, tool.h3], inlineTools, [tool.bullets, tool.numbers, tool.quote, tool.pre]
];
/** What a selection usually needs. The block menu has the rest. */
const floatingTools: Tool[][] = [inlineTools, [tool.h2, tool.h3, tool.bullets, tool.quote]];

const hint = (text: string | undefined, mac: boolean) => text?.split(" ").map(part =>
  part === "mod" ? (mac ? "⌘" : "Ctrl") : part === "shift" ? (mac ? "⇧" : "Shift") : part === "alt" ? (mac ? "⌥" : "Alt") : part
).join(mac ? "" : "+") ?? "";

type ToolsProps = {
  groups: Tool[][]; active: ReadonlySet<Command>; able: { undo: boolean; redo: boolean }; disabled?: boolean; mac: boolean;
  controls: string; className?: string; onCommand: (command: Command) => void; onLeave: () => void; barRef?: RefObject<HTMLDivElement | null>;
};

/** A row of formatting buttons with one tab stop. */
export function Tools({ groups, active, able, disabled = false, mac, controls, className, onCommand, onLeave, barRef }: ToolsProps) {
  const [stop, setStop] = useState(0);
  const roving = useRoving({ selector: "button", orientation: "horizontal" });
  const order = groups.flat();
  return (
    <div ref={barRef} role="toolbar" aria-label="Formatting" aria-controls={controls} className={className}
      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); onLeave(); } else roving(event); }}>
      {groups.map((tools, index) => (
        <div key={index} className={css.group}>
          {tools.map(item => {
            const { command, name, icon, keys, aria } = item, place = order.indexOf(item);
            const off = disabled || (command === "undo" && !able.undo) || (command === "redo" && !able.redo);
            return (
              <button key={command} type="button" className={css.tool} aria-label={name} title={`${name} ${hint(keys, mac)}`.trim()}
                aria-keyshortcuts={aria ? `${mac ? "Meta" : "Control"}+${aria}` : undefined}
                aria-pressed={command === "undo" || command === "redo" ? undefined : active.has(command)} aria-disabled={off || undefined}
                data-command={command} tabIndex={place === Math.min(stop, order.length - 1) ? 0 : -1} onFocus={() => setStop(place)}
                // Keeps the text selection while the pointer is on the bar.
                onMouseDown={event => event.preventDefault()} onClick={() => { if (!off) onCommand(command); }}>
                <HugeiconsIcon icon={icon} {...glyph} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Where a layer hangs, in the editor's own box: the middle of the selected line, and whether there is room above it. */
export type Spot = { x: number; top: number; bottom: number; above: boolean; width: number };

function useSize(ref: RefObject<HTMLElement | null>, on: unknown) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const read = () => setSize({ width: node.offsetWidth, height: node.offsetHeight });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, [ref, on]);
  return size;
}

export type LinkState = { href: string; exists: boolean };

/** One surface with two faces. It follows the selection and changes size between the tools and the link field. */
export function FloatingBar({ spot, link, narrow, onApply, onCloseLink, ...tools }: Omit<ToolsProps, "groups" | "className"> & {
  spot: Spot; link: LinkState | null; narrow: boolean; onApply: (href: string | null) => void; onCloseLink: (reason: "escape" | "outside") => void;
}) {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null), face = useRef<HTMLDivElement>(null);
  const size = useSize(face, !!link);
  const width = size?.width ?? 0, height = size?.height ?? 0;
  const x = Math.max(0, Math.min(spot.x - width / 2, spot.width - width));
  const y = spot.above ? spot.top - height - 8 : spot.bottom + 8;
  const glide = reduced ? { duration: 0 } : springs.move;
  const [settled, setSettled] = useState(false);
  // The first placement is a jump; only later ones glide.
  useEffect(() => { if (size) setSettled(true); }, [size]);
  const move = settled ? glide : { duration: 0 };
  return (
    <motion.div ref={box} className={css.float} data-below={spot.above ? undefined : ""}
      initial={{ opacity: 0, scale: reduced ? 1 : .96 }} animate={{ opacity: size ? 1 : 0, scale: 1, x, y, width: width || "auto", height: height || "auto" }}
      exit={{ opacity: 0, scale: reduced ? 1 : .98, transition: { duration: .1 } }}
      transition={{ default: move, opacity: { duration: .12 }, scale: glide }}
      style={{ originX: width ? Math.max(0, Math.min(1, (spot.x - x) / width)) : .5, originY: spot.above ? 1 : 0 }}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div key={link ? "link" : "tools"} ref={face} className={css.face}
          initial={{ opacity: 0, x: reduced ? 0 : link ? 14 : -14, filter: reduced ? "none" : "blur(3px)" }}
          animate={{ opacity: 1, x: 0, filter: reduced ? "none" : "blur(0px)" }}
          exit={{ opacity: 0, x: reduced ? 0 : link ? -14 : 14, filter: reduced ? "none" : "blur(3px)" }}
          transition={{ duration: reduced ? .1 : .18 }}>
          {link
            ? <LinkFace box={box} link={link} room={spot.width} onApply={onApply} onClose={onCloseLink} />
            : <Tools {...tools} groups={narrow ? floatingTools.slice(0, 1) : floatingTools} className={css.row} />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function LinkFace({ box, link, room, onApply, onClose }: {
  box: RefObject<HTMLElement | null>; link: LinkState; room: number;
  onApply: (href: string | null) => void; onClose: (reason: "escape" | "outside") => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(link.href);
  const [wrong, setWrong] = useState(false);
  useDismiss(true, onClose, [box]);
  useEffect(() => { input.current?.focus({ preventScroll: true }); input.current?.select(); }, []);
  const act = (name: string, icon: typeof TextBoldIcon, run: () => void, submit = false): ReactNode => (
    <button type={submit ? "submit" : "button"} className={cx(css.tool, submit && css.apply)} aria-label={name} title={name}
      onClick={submit ? undefined : run}><HugeiconsIcon icon={icon} {...glyph} /></button>
  );
  const href = richTextEditorUrl(text);
  return (
    <form role="dialog" aria-label={link.exists ? "Edit link" : "Add link"} className={css.link} noValidate style={{ maxWidth: room }}
      onSubmit={event => {
        event.preventDefault();
        event.stopPropagation();
        if (href) onApply(href); else setWrong(true);
      }}>
      <div className={css.fields}>
        <input ref={input} type="text" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} className={css.address}
          aria-label="Link address" placeholder="Paste or type a link" value={text} aria-invalid={wrong || undefined}
          aria-describedby={wrong ? id : undefined} onChange={event => { setText(event.target.value); setWrong(false); }} />
        {act(link.exists ? "Update link" : "Add link", Tick02Icon, () => {}, true)}
        {link.exists && href && act("Open link", ArrowUpRight01Icon, () => window.open(href, "_blank", "noopener"))}
        {link.exists && act("Remove link", Unlink01Icon, () => onApply(null))}
      </div>
      {wrong && <p id={id} role="alert" className={css.wrong}>Enter a web address or an email address.</p>}
    </form>
  );
}

/* ---------------------------------------------------------------- Block menu */

export type BlockItem = { command: Command; name: string; icon: typeof TextBoldIcon; sign?: string; words: string };
const blockItems: BlockItem[] = [
  { command: "text", name: "Text", icon: ParagraphIcon, words: "paragraph plain body" },
  { command: "h1", name: "Heading 1", icon: Heading01Icon, sign: "#", words: "title h1 large" },
  { command: "h2", name: "Heading 2", icon: Heading02Icon, sign: "##", words: "section h2 medium" },
  { command: "h3", name: "Heading 3", icon: Heading03Icon, sign: "###", words: "subheading h3 small" },
  { command: "bullets", name: "Bulleted list", icon: LeftToRightListBulletIcon, sign: "-", words: "unordered points ul" },
  { command: "numbers", name: "Numbered list", icon: LeftToRightListNumberIcon, sign: "1.", words: "ordered steps ol" },
  { command: "quote", name: "Quote", icon: QuoteDownIcon, sign: ">", words: "blockquote citation" },
  { command: "pre", name: "Code block", icon: SourceCodeSquareIcon, sign: "```", words: "pre snippet monospace" },
  { command: "rule", name: "Divider", icon: MinusSignIcon, sign: "---", words: "rule line separator hr" }
];

/** Blocks whose name or a keyword has a word starting with what was typed. */
export function findBlocks(query: string): BlockItem[] {
  const term = query.trim().toLowerCase();
  if (!term) return blockItems;
  const squeezed = term.replace(/\s/g, "");
  return blockItems.filter(item => item.name.toLowerCase().replace(/\s/g, "").startsWith(squeezed)
    || `${item.name} ${item.words}`.toLowerCase().split(" ").some(word => word.startsWith(term)));
}

export function BlockMenu({ id, items, index, spot, room, onHover, onPick }: {
  id: string; items: BlockItem[]; index: number; spot: Spot; room: number; onHover: (index: number) => void; onPick: (item: BlockItem) => void;
}) {
  const reduced = useReducedMotion();
  const body = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null);
  const mark = useId();
  const size = useSize(body, null);
  const height = Math.min(size?.height ?? 0, room);
  const width = Math.min(248, spot.width);
  const left = Math.max(0, Math.min(spot.x - 12, spot.width - width));
  useEffect(() => { list.current?.children[index]?.scrollIntoView({ block: "nearest" }); }, [index]);
  return (
    <motion.div className={css.menu} data-above={spot.above || undefined}
      style={{ left, top: spot.above ? undefined : spot.bottom + 6, bottom: spot.above ? `calc(100% - ${spot.top - 6}px)` : undefined, width, originX: 0, originY: spot.above ? 1 : 0 }}
      initial={{ opacity: 0, scale: reduced ? 1 : .94, height: "auto" }} animate={{ opacity: 1, scale: 1, height: height || "auto" }}
      exit={{ opacity: 0, scale: reduced ? 1 : .97, transition: { duration: .1 } }}
      transition={{ default: reduced ? { duration: 0 } : springs.move, opacity: { duration: .12 } }}
      onMouseDown={event => event.preventDefault()}>
      <div ref={body} className={css.menuBody}>
        <div ref={list} id={id} role="listbox" aria-label="Blocks">
          {items.map((item, place) => (
            <div key={item.command} id={`${id}-${item.command}`} role="option" aria-selected={place === index} className={css.item}
              onPointerMove={() => { if (place !== index) onHover(place); }} onClick={() => onPick(item)}>
              {place === index && (
                <motion.span className={css.marker} layoutId={mark} layoutDependency={index} style={{ borderRadius: 12 }}
                  transition={reduced ? { duration: 0 } : springs.snap} aria-hidden="true" />
              )}
              <HugeiconsIcon icon={item.icon} {...glyph} />
              <span className={css.itemName}>{item.name}</span>
              {item.sign && <span className={css.sign} aria-hidden="true">{item.sign}</span>}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/** Up, Down, Home, End, Enter, Tab and Escape while the menu is open. Returns true when the key was used. */
export function menuKeys(event: KeyboardEvent, count: number, index: number, act: { move: (index: number) => void; pick: () => void; close: () => void }) {
  switch (event.key) {
    case "ArrowDown": act.move((index + 1) % count); break;
    case "ArrowUp": act.move((index - 1 + count) % count); break;
    case "Enter": case "Tab": act.pick(); break;
    case "Escape": act.close(); break;
    default: return false;
  }
  event.preventDefault();
  return true;
}
