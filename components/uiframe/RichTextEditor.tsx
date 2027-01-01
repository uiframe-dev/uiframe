/* UIFrame. MIT licence. */
"use client";

import {
  useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState,
  type CSSProperties, type FormEvent, type KeyboardEvent, type Ref
} from "react";
import { AnimatePresence } from "motion/react";
import { VisuallyHidden, cx, useMediaQuery } from "./core";
import {
  blank, codeHtml, escape, fill, looksLikeMarkdown, plainText, richTextEditorFromMarkdown, richTextEditorSanitize,
  richTextEditorToMarkdown, richTextEditorUrl, serialize
} from "./richTextEditorFormat";
import { BlockMenu, FloatingBar, Tools, findBlocks, fixedTools, menuKeys, type BlockItem, type Command, type LinkState, type Spot } from "./richTextEditorParts";
import css from "./RichTextEditor.module.css";

export { richTextEditorFromMarkdown, richTextEditorSanitize, richTextEditorToMarkdown, richTextEditorUrl };

/** The same content in every form. Markdown and text are worked out only when they are read. */
export type RichTextEditorValue = { html: string; readonly markdown: string; readonly text: string; empty: boolean };
export type RichTextEditorHistory = { canUndo: boolean; canRedo: boolean };

export type RichTextEditorHandle = {
  focus: () => void;
  getHTML: () => string;
  getMarkdown: () => string;
  getText: () => string;
  /** These replace the content as one undo step. */
  setHTML: (html: string) => void;
  setMarkdown: (markdown: string) => void;
  clear: () => void;
  undo: () => void;
  redo: () => void;
  element: HTMLDivElement | null;
};

export type RichTextEditorProps = {
  /** Clean HTML: p, h1, h2, h3, ul, ol, li, blockquote, pre, hr, strong, em, s, code, a and br. An empty editor is "". */
  value?: string;
  defaultValue?: string;
  /** Starting content as Markdown, used when there is no HTML. */
  defaultMarkdown?: string;
  /** Called after every edit with the clean HTML, and with the same content as Markdown and plain text. */
  onChange?: (html: string, value: RichTextEditorValue) => void;
  /** For undo and redo buttons of your own. */
  onHistoryChange?: (history: RichTextEditorHistory) => void;
  /** "floating" shows the tools over a selection, "fixed" keeps all of them above the text. */
  toolbar?: "floating" | "fixed";
  /** Accessible name of the text field. */
  label: string;
  placeholder?: string;
  /** Shown on an empty line that holds the caret. */
  blockHint?: string;
  id?: string;
  "aria-describedby"?: string;
  /** Height of the writing area before it starts to grow. */
  minHeight?: number;
  /** The writing area scrolls past this height. */
  maxHeight?: number;
  autoFocus?: boolean;
  invalid?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  className?: string;
  ref?: Ref<RichTextEditorHandle>;
};

const valueOf = (html: string): RichTextEditorValue => ({
  html, empty: !html,
  get markdown() { return richTextEditorToMarkdown(html); },
  get text() { return plainText(new DOMParser().parseFromString(html, "text/html").body); }
});

const run = (command: string, value?: string) => document.execCommand(command, false, value);

/* ---------------------------------------------------------------- Caret as a path, so it survives a rebuilt DOM */

type Mark = { path: number[]; offset: number };
type Step = { html: string; from: Mark | null; to: Mark | null };

// Neighbouring text nodes count as one, because they are one after the HTML is parsed again.
function markOf(root: HTMLElement, node: Node, offset: number): Mark {
  const path: number[] = [];
  let point = offset;
  if (node.nodeType !== Node.TEXT_NODE) {
    let place = 0;
    for (let index = 0; index < offset; index++) {
      const child = node.childNodes[index];
      if (!(child.nodeType === Node.TEXT_NODE && child.previousSibling?.nodeType === Node.TEXT_NODE)) place++;
    }
    point = place;
  }
  for (let current: Node = node; current !== root; current = current.parentNode!) {
    let place = 0, joined = current.nodeType === Node.TEXT_NODE;
    for (let before = current.previousSibling; before; before = before.previousSibling) {
      if (joined && before.nodeType === Node.TEXT_NODE) { if (current === node) point += before.textContent!.length; continue; }
      joined = false;
      if (!(before.nodeType === Node.TEXT_NODE && before.previousSibling?.nodeType === Node.TEXT_NODE)) place++;
    }
    path.unshift(place);
    if (!current.parentNode) break;
  }
  return { path, offset: point };
}
function pointOf(root: HTMLElement, { path, offset }: Mark): [Node, number] {
  let node: Node = root;
  for (const place of path) {
    const next = node.childNodes[Math.min(place, node.childNodes.length - 1)];
    if (!next) break;
    node = next;
  }
  return [node, Math.min(offset, node.nodeType === Node.TEXT_NODE ? node.textContent!.length : node.childNodes.length)];
}

/** Browser commands can leave a list or quote inside the paragraph it was made from. This moves blocks out beside it. */
function liftBlocks(parent: Element) {
  const isBlock = (node: Node) => /^(P|DIV|H[1-6]|UL|OL|BLOCKQUOTE|PRE|HR)$/.test(node.nodeName);
  for (let child = parent.firstElementChild; child;) {
    if (!/^(P|DIV|H[1-6])$/.test(child.tagName) || !Array.from(child.childNodes).some(isBlock)) {
      if (child.tagName === "BLOCKQUOTE") liftBlocks(child);
      child = child.nextElementSibling;
      continue;
    }
    const out: Element[] = [];
    let line: Element | null = null;
    for (const node of Array.from(child.childNodes)) {
      if (isBlock(node)) { out.push(node as Element); line = null; continue; }
      if (!line && !node.textContent?.trim()) continue;
      if (!line) out.push(line = document.createElement(child.tagName === "DIV" ? "p" : child.tagName));
      line.append(node);
    }
    child.replaceWith(...out);
    // What came out may itself hold blocks, so the walk goes on from there.
    child = out[0];
  }
}

const inlineMarks: [RegExp, string][] = [
  [/\*\*([^\s*](?:[^*]*[^\s*])?)\*\*$/, "strong"], [/(?<![\w_])__([^\s_](?:[^_]*[^\s_])?)__$/, "strong"],
  [/(?<![*\w])\*([^\s*](?:[^*]*[^\s*])?)\*$/, "em"], [/(?<![\w_])_([^\s_](?:[^_]*[^\s_])?)_$/, "em"],
  [/~~([^\s~](?:[^~]*[^\s~])?)~~$/, "s"], [/`([^`]+)`$/, "code"]
];
const starters: Record<string, Command> = {
  "#": "h1", "##": "h2", "###": "h3", "-": "bullets", "*": "bullets", "+": "bullets", "1.": "numbers", "1)": "numbers", ">": "quote"
};

/** The part of the window the editor can draw over: the viewport, cut by any ancestor that clips. */
function clipOf(node: HTMLElement) {
  let top = 0, bottom = window.innerHeight;
  for (let parent = node.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (!/auto|scroll|hidden|clip/.test(getComputedStyle(parent).overflowY)) continue;
    const box = parent.getBoundingClientRect();
    top = Math.max(top, box.top);
    bottom = Math.min(bottom, box.bottom);
  }
  return { top, bottom };
}

export function RichTextEditor({
  value, defaultValue = "", defaultMarkdown, onChange, onHistoryChange, toolbar = "floating", label, placeholder = "Start writing",
  blockHint = "Type / for blocks", id, "aria-describedby": describedBy, minHeight = 140, maxHeight, autoFocus = false,
  invalid = false, readOnly = false, disabled = false, className, ref
}: RichTextEditorProps) {
  const own = useId();
  const editorId = id ?? own;
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const emitted = useRef<string | null>(null);
  const range = useRef<Range | null>(null);
  const steps = useRef<{ list: Step[]; at: number; time: number; kind: string }>({ list: [], at: -1, time: 0, kind: "" });
  // While a command reshapes the text in several moves, the moves in between are not reported.
  const working = useRef(false);
  const pressing = useRef(false);
  const latest = useRef({ onChange, onHistoryChange });
  latest.current = { onChange, onHistoryChange };
  const [active, setActive] = useState<ReadonlySet<Command>>(new Set());
  const [able, setAble] = useState({ undo: false, redo: false });
  const [empty, setEmpty] = useState(!(value ?? (defaultValue || defaultMarkdown)));
  const [link, setLinkState] = useState<LinkState | null>(null);
  const linking = useRef(false);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [menu, setMenu] = useState<{ query: string; spot: Spot; room: number } | null>(null);
  const [pick, setPick] = useState(0);
  const armed = useRef(false);
  const [news, setNews] = useState("");
  const [mac, setMac] = useState(false);
  const coarse = useMediaQuery("(pointer: coarse)");
  const locked = readOnly || disabled;
  const found = menu ? findBlocks(menu.query) : [];

  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  const setLink = useCallback((next: LinkState | null) => { linking.current = !!next; setLinkState(next); }, []);

  /* ------------------------------------------------------------ Selection */

  /** The selection, when it is inside this editor. */
  const selected = useCallback(() => {
    const selection = document.getSelection();
    if (!selection?.rangeCount) return null;
    const current = selection.getRangeAt(0);
    return root.current?.contains(current.commonAncestorContainer) ? current : null;
  }, []);
  const around = useCallback((selector: string) => {
    const node = selected()?.startContainer;
    const element = node instanceof Element ? node : node?.parentElement;
    const match = element?.closest<HTMLElement>(selector);
    return match && root.current?.contains(match) && match !== root.current ? match : null;
  }, [selected]);
  const caret = useCallback((node: Node, offset: number, end?: [Node, number]) => {
    document.getSelection()?.setBaseAndExtent(node, offset, ...(end ?? [node, offset] as const));
  }, []);
  /** The child of the editor that holds the start of the selection. */
  const top = useCallback((node: Node | undefined | null = selected()?.startContainer) => {
    let current = node ?? null;
    if (current === root.current) return (root.current?.childNodes[Math.min(selected()?.startOffset ?? 0, root.current.childNodes.length - 1)] ?? null) as HTMLElement | null;
    while (current && current.parentNode !== root.current) current = current.parentNode;
    return current as HTMLElement | null;
  }, [selected]);

  // The kit draws strong text at 500, which the browser does not count as bold. While it is asked about
  // bold (or told to change it) the weight is raised for that one synchronous call; it never reaches the screen.
  const weighed = useCallback(<T,>(task: () => T): T => {
    const node = root.current;
    node?.setAttribute("data-weigh", "");
    try { return task(); } finally { node?.removeAttribute("data-weigh"); }
  }, []);

  /** Where a layer for this range goes, or null when the range is scrolled out of sight. */
  const locate = useCallback((target: Range, wantAbove: boolean, need: number): Spot | null => {
    const frame = host.current!, area = root.current!.getBoundingClientRect(), box = frame.getBoundingClientRect();
    let rects = Array.from(target.getClientRects()).filter(rect => rect.height);
    if (!rects.length) {
      const node = target.startContainer;
      rects = [(node instanceof Element ? node : node.parentElement!).getBoundingClientRect()];
    }
    const clip = clipOf(frame), first = rects[0], last = rects[rects.length - 1];
    const roomAbove = Math.max(first.top, area.top) - clip.top, roomBelow = clip.bottom - Math.min(last.bottom, area.bottom);
    const above = wantAbove ? roomAbove >= need || roomAbove > roomBelow : roomBelow < need && roomAbove > roomBelow;
    const line = above ? first : last;
    if (line.bottom < area.top + 4 || line.top > area.bottom - 4) return null;
    const row = rects.filter(rect => Math.abs(rect.top - line.top) < line.height / 2);
    const left = Math.min(...row.map(rect => rect.left)), right = Math.max(...row.map(rect => rect.right));
    return {
      x: (left + right) / 2 - box.left - frame.clientLeft, top: line.top - box.top - frame.clientTop,
      bottom: line.bottom - box.top - frame.clientTop, above, width: frame.clientWidth
    };
  }, []);

  const follow = useCallback(() => {
    const here = selected(), focused = !!host.current?.contains(document.activeElement);
    if (linking.current && range.current) { setSpot(before => locate(range.current!, !coarse, 56) ?? before); return; }
    const wanted = toolbar === "floating" && !locked && focused && here && !here.collapsed && here.toString().trim() && !around("pre");
    setSpot(before => !wanted ? null : pressing.current && !before ? null : locate(here!, !coarse, 56));
  }, [around, coarse, locate, locked, selected, toolbar]);

  /** Opens, updates or closes the block menu from the text before the caret. */
  const seek = useCallback(() => {
    const here = selected(), node = here?.startContainer;
    const typed = armed.current && here?.collapsed && node?.nodeType === Node.TEXT_NODE && !around("pre,code,a")
      ? /(?:^|[\s\u200b])\/([^/\n]{0,24})$/.exec(node.textContent!.slice(0, here.startOffset)) : null;
    if (!typed) armed.current = false;
    if (!typed || !findBlocks(typed[1]).length) { setMenu(null); return; }
    const slash = document.createRange();
    slash.setStart(node!, here!.startOffset - typed[1].length - 1);
    slash.setEnd(node!, here!.startOffset - typed[1].length);
    const place = locate(slash, false, 300);
    if (!place) { setMenu(null); return; }
    const box = host.current!.getBoundingClientRect(), clip = clipOf(host.current!);
    const room = (place.above ? box.top + place.top - clip.top : clip.bottom - box.top - place.bottom) - 14;
    setMenu({ query: typed[1], spot: place, room: Math.max(132, Math.min(340, room)) });
  }, [around, locate, selected]);
  useEffect(() => setPick(0), [menu?.query]);

  const inspect = useCallback(() => {
    const node = root.current, here = selected();
    if (!node) return;
    const quiet = node.querySelector("[data-hint]");
    const line = here?.collapsed && document.activeElement === node ? around("p,h1,h2,h3") : null;
    const wantsHint = line && !line.textContent?.replace(/\u200b/g, "") && line.parentElement === node && node.children.length > 1 ? line : null;
    if (quiet && quiet !== wantsHint) quiet.removeAttribute("data-hint");
    wantsHint?.setAttribute("data-hint", wantsHint.tagName === "P" ? blockHint : "Heading " + wantsHint.tagName[1]);
    if (!here) { follow(); return; }
    if (!linking.current) range.current = here.cloneRange();
    const now = steps.current.list[steps.current.at];
    if (now && !working.current && document.activeElement === node) {
      now.from = markOf(node, here.startContainer, here.startOffset);
      now.to = markOf(node, here.endContainer, here.endOffset);
    }
    const next = new Set<Command>();
    if (weighed(() => document.queryCommandState("bold"))) next.add("bold");
    if (document.queryCommandState("italic")) next.add("italic");
    if (document.queryCommandState("strikeThrough")) next.add("strike");
    if (around("code")) next.add("code");
    if (around("a")) next.add("link");
    for (const tag of ["h1", "h2", "h3", "pre"] as const) if (around(tag)) next.add(tag);
    if (around("blockquote")) next.add("quote");
    const list = around("ul,ol");
    if (list) next.add(list.tagName === "UL" ? "bullets" : "numbers");
    setActive(before => before.size === next.size && [...next].every(command => before.has(command)) ? before : next);
    follow();
    seek();
  }, [around, blockHint, follow, seek, selected, weighed]);

  /* ------------------------------------------------------------ Content, history and reports */

  /** Browsers copy computed styles onto what they insert or reshape; the sheet already covers all of it. */
  const unstyle = useCallback(() => {
    root.current?.querySelectorAll<HTMLElement>("[style],font[color]").forEach(node => {
      node.removeAttribute("color");
      // A mark being switched off inside another one is written as a style, so those stay.
      const { fontWeight, fontStyle, textDecorationLine } = node.style;
      if (!fontWeight && !fontStyle && !textDecorationLine) node.removeAttribute("style");
    });
  }, []);

  /** Puts back the shape every edit may rely on: blocks at the top, and a held-open last line in code. */
  const shape = useCallback(() => {
    const node = root.current!;
    const focused = document.activeElement === node;
    if (!node.firstElementChild || (node.childNodes.length === 1 && node.firstChild!.nodeName === "BR")) {
      if (!node.textContent) {
        node.innerHTML = blank;
        if (focused) caret(node.firstChild!, 0);
      } else if (focused) run("formatBlock", "<p>");
    }
    if (node.querySelector(":is(p,div,h1,h2,h3) > :is(p,div,h1,h2,h3,ul,ol,blockquote,pre,hr)")) {
      // Moving nodes drops the selection, so its ends are held by the nodes themselves.
      const here = selected();
      const hold = (at: Node, offset: number): [Node, number] => {
        let end: [Node, number] = [at, offset];
        while (end[0].nodeType === Node.ELEMENT_NODE && end[0].childNodes.length) {
          const past = end[1] >= end[0].childNodes.length, next: Node = end[0].childNodes[past ? end[0].childNodes.length - 1 : end[1]];
          if (next.nodeName === "BR" || next.nodeName === "HR") break;
          end = [next, past ? next.nodeType === Node.TEXT_NODE ? next.textContent!.length : next.childNodes.length : 0];
        }
        return end;
      };
      const from = here && hold(here.startContainer, here.startOffset), to = here && hold(here.endContainer, here.endOffset);
      liftBlocks(node);
      if (from && to && node.contains(from[0]) && node.contains(to[0])) caret(...from, to);
    }
    Array.from(node.children).forEach(child => {
      if (child.tagName !== "DIV") return;
      const line = document.createElement("p"), here = selected()?.cloneRange();
      const inside = here && child.contains(here.startContainer), itself = here?.startContainer === child;
      line.append(...child.childNodes);
      child.replaceWith(line);
      if (inside && here) caret(itself ? line : here.startContainer, here.startOffset);
    });
    node.querySelectorAll("pre").forEach(code => { if (code.lastChild?.nodeName !== "BR") code.append(document.createElement("br")); });
  }, [caret, selected]);

  const showHistory = useCallback(() => {
    const { list, at } = steps.current, undo = at > 0, redo = at < list.length - 1;
    setAble(before => {
      if (before.undo === undo && before.redo === redo) return before;
      latest.current.onHistoryChange?.({ canUndo: undo, canRedo: redo });
      return { undo, redo };
    });
  }, []);

  /** Stores the text as a step. Typing without a pause stays one step. */
  const record = useCallback((kind: string) => {
    const node = root.current!, history = steps.current, here = selected();
    const html = node.innerHTML.replace(/ data-hint="[^"]*"/g, "").replace(/<pre>\n/g, "<pre>\n\n");
    if (history.list[history.at]?.html === html) return;
    const step: Step = {
      html, from: here ? markOf(node, here.startContainer, here.startOffset) : null, to: here ? markOf(node, here.endContainer, here.endOffset) : null
    };
    const now = performance.now();
    if (kind !== "step" && history.at > 0 && history.kind === kind && now - history.time < 1000 && history.at === history.list.length - 1) {
      history.list[history.at] = step;
    } else {
      history.list = [...history.list.slice(0, history.at + 1), step].slice(-200);
      history.at = history.list.length - 1;
    }
    history.time = now;
    history.kind = kind;
    showHistory();
  }, [selected, showHistory]);

  const emit = useCallback((kind = "step") => {
    const node = root.current;
    if (!node) return;
    if (kind !== "history") { shape(); unstyle(); record(kind); }
    const html = serialize(node);
    setEmpty(!node.textContent?.replace(/\u200b/g, "").trim() && !node.querySelector("li,blockquote,h1,h2,h3,pre,hr") && node.children.length < 2);
    if (html !== emitted.current) {
      emitted.current = html;
      latest.current.onChange?.(html, valueOf(html));
    }
    inspect();
  }, [inspect, record, shape, unstyle]);

  const travel = useCallback((by: -1 | 1) => {
    const node = root.current, history = steps.current, step = history.list[history.at + by];
    if (!node || !step) return;
    history.at += by;
    history.kind = "";
    node.innerHTML = step.html;
    if (step.from && step.to && host.current?.contains(document.activeElement)) caret(...pointOf(node, step.from), pointOf(node, step.to));
    showHistory();
    emit("history");
    setNews(by < 0 ? "Undone" : "Redone");
  }, [caret, emit, showHistory]);

  // The DOM is the source of truth while someone types. It is rewritten only when the value came from outside.
  const starting = useRef(defaultValue || (defaultMarkdown ? richTextEditorFromMarkdown(defaultMarkdown) : ""));
  // Markdown comes out escaped, so it can stand in the first HTML. Given HTML has to be cleaned first, and that needs a browser.
  const [written] = useState(() => value === undefined && !defaultValue && defaultMarkdown ? { __html: fill(starting.current) } : undefined);
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const incoming = value ?? (emitted.current === null ? starting.current : emitted.current);
    if (incoming === emitted.current) return;
    const html = richTextEditorSanitize(incoming);
    node.innerHTML = fill(html);
    emitted.current = value ?? html;
    setEmpty(!html);
    record("step");
  }, [value, record]);

  useEffect(() => {
    let frame = 0;
    const change = () => { if (!working.current) inspect(); };
    const place = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { follow(); seek(); }); };
    const release = () => { if (pressing.current) { pressing.current = false; place(); } };
    document.addEventListener("selectionchange", change);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", change);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, [inspect, follow, seek]);

  // Focus moves into the link field, so the text it is for is painted by hand.
  useEffect(() => {
    if (!link || !range.current || range.current.collapsed || typeof Highlight === "undefined") return;
    CSS.highlights.set("uf-editor-held", new Highlight(range.current));
    return () => { CSS.highlights.delete("uf-editor-held"); };
  }, [link]);

  /* ------------------------------------------------------------ Inserting */

  const insert = useCallback((html: string) => { run("insertHTML", html); unstyle(); }, [unstyle]);

  /** Puts whole blocks at the caret, splitting the block that holds it. */
  const insertBlocks = useCallback((html: string) => {
    if (!selected()?.collapsed) run("delete");
    const here = selected(), block = top();
    if (!here || !block) return;
    // Inside a list or quote the browser's own merge gives the better result.
    if (/^(UL|OL|BLOCKQUOTE)$/.test(block.tagName) && !/<(pre|hr|h\d)/.test(html)) { insert(html); return; }
    const parts = document.createRange().createContextualFragment(fill(html));
    const nodes = Array.from(parts.children) as HTMLElement[];
    if (/^(P|H1|H2|H3)$/.test(block.tagName)) {
      const rest = document.createRange();
      rest.setStart(here.startContainer, here.startOffset);
      rest.setEndAfter(block.lastChild ?? block);
      const tail = document.createElement(block.tagName);
      tail.append(rest.extractContents());
      block.after(...nodes, ...(tail.textContent?.trim() ? [tail] : []));
      if (!block.textContent?.replace(/\u200b/g, "").trim()) block.remove();
    } else block.after(...nodes);
    const last = nodes[nodes.length - 1];
    if (last.tagName === "HR") {
      const line = last.nextElementSibling ?? document.createElement("p");
      if (!line.parentNode) { line.innerHTML = "<br>"; last.after(line); }
      caret(line, 0);
    } else {
      const end = document.createRange();
      end.selectNodeContents(last);
      if (last.lastChild?.nodeName === "BR") end.setEndBefore(last.lastChild);
      end.collapse(false);
      caret(end.startContainer, end.startOffset);
    }
  }, [caret, insert, selected, top]);

  const insertData = useCallback((data: DataTransfer) => {
    const html = data.getData("text/html"), text = data.getData("text/plain").replace(/\r\n?/g, "\n");
    if (around("pre")) { insertCode(text); return; }
    const url = !html || /^https?:\/\/\S+$/.test(text.trim()) ? richTextEditorUrl(text.trim()) : null;
    if (url && /^https?:/i.test(text.trim()) && !/\s/.test(text.trim())) {
      // An address pasted over selected words links them.
      if (!selected()?.collapsed) run("createLink", url);
      else insert(`<a href="${escape(url)}">${escape(text.trim())}</a>`);
      return;
    }
    const clean = html ? richTextEditorSanitize(html) : looksLikeMarkdown(text) ? richTextEditorFromMarkdown(text)
      : text.split(/\n+/).filter(line => line.trim()).map(line => `<p>${escape(line)}</p>`).join("");
    if (!clean) return;
    // One paragraph joins the line it is pasted into; several stay blocks.
    const single = /^<p>((?:(?!<\/?p>).)*)<\/p>$/.exec(clean);
    if (single) insert(single[1]); else insertBlocks(clean);
  }, [around, insert, insertBlocks, selected]);

  /** Text goes into a code block as text, line breaks included. */
  function insertCode(text: string) {
    const here = document.getSelection()!.getRangeAt(0);
    here.deleteContents();
    const node = document.createTextNode(text);
    here.insertNode(node);
    document.getSelection()!.setBaseAndExtent(node, text.length, node, text.length);
  }

  /* ------------------------------------------------------------ Commands */

  /** Focuses the text with the selection it had, so a toolbar press acts on what was selected. */
  function resume() {
    const node = root.current;
    if (!node) return;
    // The live selection wins; the saved one is only for coming back from the toolbar or the link field.
    if (document.activeElement === node && selected()) return;
    const saved = range.current;
    node.focus({ preventScroll: true });
    const selection = document.getSelection();
    if (saved && node.contains(saved.commonAncestorContainer)) {
      selection?.removeAllRanges();
      selection?.addRange(saved);
    } else {
      selection?.selectAllChildren(node);
      selection?.collapseToEnd();
    }
  }

  function leaveQuote() {
    run("outdent");
    if (!around("p,li")) run("formatBlock", "<p>");
  }

  function toggleList(command: "insertUnorderedList" | "insertOrderedList") {
    // A list cannot sit inside a paragraph or heading, and the browser would put it there.
    if (around("p,h1,h2,h3") && !around("li")) run("formatBlock", "<div>");
    run(command);
    // Turning a list off can leave bare text behind.
    if (!around("li,p,h1,h2,h3,blockquote")) run("formatBlock", "<p>");
  }

  /** Turns whatever holds the caret back into paragraphs. */
  function plain() {
    if (around("pre")) splitCode();
    if (around("ul")) toggleList("insertUnorderedList"); else if (around("ol")) toggleList("insertOrderedList");
    if (around("blockquote")) leaveQuote();
  }

  function splitCode() {
    const code = around("pre"), here = selected();
    if (!code || !here) return;
    const before = document.createRange();
    before.setStart(code, 0);
    before.setEnd(here.startContainer, here.startOffset);
    const row = before.toString().split("\n"), lines = plainText(code).split("\n").map(line => {
      const block = document.createElement("p");
      if (line) block.textContent = line; else block.append(document.createElement("br"));
      return block;
    });
    code.replaceWith(...lines);
    const line = lines[Math.min(row.length, lines.length) - 1];
    caret(line.firstChild!, line.textContent ? Math.min(row[row.length - 1].length, line.textContent.length) : 0);
  }

  /** The selected blocks become one code block, a line each. */
  function makeCode() {
    const here = selected(), first = top(here?.startContainer), last = top(here?.endContainer) ?? first;
    if (!here || !first || !last) return;
    const picked: Element[] = [];
    for (let node: Element | null = first; node; node = node.nextElementSibling) { picked.push(node); if (node === last) break; }
    const text = picked.map(node => plainText(node)).join("\n");
    const code = document.createRange().createContextualFragment(fill(codeHtml(text))).firstElementChild!;
    const before = document.createRange();
    before.setStart(first, 0);
    before.setEnd(here.startContainer, here.startOffset);
    const offset = Math.min(before.toString().replace(/\u200b/g, "").length, text.length);
    first.before(code);
    picked.forEach(node => node.remove());
    if (code.firstChild?.nodeType === Node.TEXT_NODE) caret(code.firstChild, offset); else caret(code, 0);
  }

  function addRule() {
    const block = top();
    if (!block) return;
    const rule = document.createElement("hr"), vacant = block.tagName === "P" && !block.textContent?.replace(/\u200b/g, "").trim();
    if (vacant) { block.before(rule); caret(block, 0); return; }
    const line = document.createElement("p");
    line.append(document.createElement("br"));
    block.after(rule, line);
    caret(line, 0);
  }

  /** Places the caret after an element, outside its mark. The invisible character goes away with the next letter. */
  function stepOut(element: Element) {
    const after = document.createTextNode("\u200b");
    element.after(after);
    caret(after, 1);
  }

  function toggleCode() {
    const current = around("code"), here = selected();
    if (current) {
      if (here?.collapsed && here.startContainer === current.lastChild && here.startOffset === (current.textContent ?? "").length) {
        // At the end of the code, the shortcut steps out of it instead of removing it.
        stepOut(current);
        return;
      }
      const whole = document.createRange();
      whole.selectNode(current);
      const selection = document.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(whole);
      run("removeFormat");
    } else if (here && !here.collapsed) {
      const text = here.toString();
      if (/\n/.test(text.trim())) return;
      insert(`<code>${escape(text)}</code>`);
      const made = around("code") ?? (selected()?.startContainer.previousSibling as Element | null);
      if (made?.nodeName === "CODE") caret(made, 0, [made, made.childNodes.length]);
    }
  }

  function openLink() {
    const anchor = around("a");
    if (anchor) {
      const whole = document.createRange();
      whole.selectNodeContents(anchor);
      range.current = whole;
    } else range.current = selected()?.cloneRange() ?? range.current;
    setLink({ href: anchor?.getAttribute("href") ?? "", exists: !!anchor });
    follow();
  }

  function closeLink(reason: "escape" | "outside") {
    setLink(null);
    if (reason === "escape") resume();
    requestAnimationFrame(follow);
  }

  function applyLink(href: string | null) {
    setLink(null);
    working.current = true;
    resume();
    if (href === null) run("unlink");
    else if (selected()?.collapsed) insert(`<a href="${escape(href)}">${escape(href.replace(/^(https?:\/\/|mailto:|tel:)/, ""))}</a>`);
    else run("createLink", href);
    document.getSelection()?.collapseToEnd();
    working.current = false;
    setNews(href === null ? "Link removed" : "Link added");
    emit();
  }

  function perform(command: Command) {
    if (locked) return;
    resume();
    if (command === "undo" || command === "redo") { travel(command === "undo" ? -1 : 1); return; }
    if (command === "link") { if (!around("pre")) openLink(); return; }
    if (around("pre") && /^(bold|italic|strike|code)$/.test(command)) return;
    armed.current = false;
    working.current = true;
    const on = /^(h1|h2|h3|pre)$/.test(command) && !!around(command);
    switch (command) {
      case "bold": if (!around("h1,h2,h3")) weighed(() => run("bold")); break;
      case "italic": run("italic"); break;
      case "strike": run("strikeThrough"); break;
      case "code": toggleCode(); break;
      case "text": plain(); run("formatBlock", "<p>"); break;
      case "h1": case "h2": case "h3": plain(); run("formatBlock", on ? "<p>" : `<${command}>`); break;
      case "bullets": if (around("pre")) splitCode(); toggleList("insertUnorderedList"); break;
      case "numbers": if (around("pre")) splitCode(); toggleList("insertOrderedList"); break;
      case "quote": if (around("pre")) splitCode(); if (around("blockquote")) leaveQuote(); else run("indent"); break;
      case "pre": if (on) splitCode(); else makeCode(); break;
      case "rule": addRule(); break;
    }
    working.current = false;
    emit();
  }

  function choose(item: BlockItem) {
    const here = selected();
    if (!here || !menu) return;
    const typed = document.createRange();
    typed.setStart(here.startContainer, Math.max(0, here.startOffset - menu.query.length - 1));
    typed.setEnd(here.startContainer, here.startOffset);
    armed.current = false;
    working.current = true;
    caret(typed.startContainer, typed.startOffset, [typed.endContainer, typed.endOffset]);
    run("delete");
    range.current = selected()?.cloneRange() ?? null;
    setMenu(null);
    perform(item.command);
    setNews(item.name);
  }

  /* ------------------------------------------------------------ Typing */

  /** Markdown typed at the start of a line or around a word becomes what it stands for. Undo brings the characters back. */
  function translate(): boolean {
    const here = selected(), node = here?.startContainer;
    if (!here?.collapsed || node?.nodeType !== Node.TEXT_NODE || around("pre,code")) return false;
    const before = node.textContent!.slice(0, here.startOffset), block = around("p");
    if (block && !around("li")) {
      const lead = document.createRange();
      lead.setStart(block, 0);
      lead.setEnd(node, here.startOffset);
      const text = lead.toString().replace(/\u200b/g, ""), whole = block.textContent!.replace(/\u200b/g, "");
      const command = whole === "---" ? "rule" : whole === "```" ? "pre" : /[ \u00a0]$/.test(text) ? starters[text.slice(0, -1)] : undefined;
      if (command && (!around("blockquote") || command === "bullets" || command === "numbers")) {
        record("step");
        working.current = true;
        caret(block, 0, [node, here.startOffset]);
        run("delete");
        if (command === "pre" || command === "rule") { const held = around("p"); if (held && !held.firstChild) held.append(document.createElement("br")); }
        range.current = selected()?.cloneRange() ?? null;
        perform(command);
        return true;
      }
    }
    const address = /\[([^\]\n]+)\]\(([^\s)]+)\)$/.exec(before), href = address && richTextEditorUrl(address[2]);
    const mark = inlineMarks.find(([pattern]) => pattern.test(before));
    if (!href && !mark) return false;
    const [all, text] = href ? address! : mark![0].exec(before)!;
    record("step");
    const target = document.createRange();
    target.setStart(node, here.startOffset - all.length);
    target.setEnd(node, here.startOffset);
    target.deleteContents();
    const element = document.createElement(href ? "a" : mark![1]);
    element.textContent = text;
    if (href) element.setAttribute("href", href);
    target.insertNode(element);
    stepOut(element);
    emit();
    return true;
  }

  function input(event: FormEvent<HTMLDivElement>) {
    if (working.current) return;
    const native = event.nativeEvent as InputEvent;
    if (native.data === "/") armed.current = true;
    if (native.isComposing) { emit("type"); return; }
    // The invisible character that held the caret outside a mark has done its work.
    const here = selected(), node = here?.startContainer;
    if (here?.collapsed && node?.nodeType === Node.TEXT_NODE && node.textContent!.length > 1 && node.textContent!.includes("\u200b")) {
      const text = node.textContent!, offset = here.startOffset;
      node.textContent = text.replace(/\u200b/g, "");
      caret(node, offset - (text.slice(0, offset).match(/\u200b/g)?.length ?? 0));
    }
    emit(/^insert(Text|CompositionText)$/.test(native.inputType) ? "type" : /^delete/.test(native.inputType) ? "delete" : "step");
    if (/^insert(Text|CompositionText)$/.test(native.inputType)) translate();
  }

  const atStart = (block: Element) => {
    const here = selected();
    if (!here?.collapsed) return false;
    const lead = document.createRange();
    lead.setStart(block, 0);
    lead.setEnd(here.startContainer, here.startOffset);
    return !lead.toString().replace(/\u200b/g, "") && !lead.cloneContents().querySelector("br");
  };

  /** Enter and Backspace where the browser's own answer is wrong. Runs on beforeinput, so phone keyboards get it too. */
  function reshape(type: string): boolean {
    const here = selected();
    if (!here) return false;
    const code = around("pre");
    if (type === "insertParagraph" || type === "insertLineBreak") {
      if (menu && found[pick]) { choose(found[pick]); return true; }
      if (code) {
        const text = plainText(code) + (code.textContent?.endsWith("\n") ? "\n" : "");
        const lead = document.createRange();
        lead.setStart(code, 0);
        lead.setEnd(here.startContainer, here.startOffset);
        const last = here.collapsed && lead.toString().length === (code.textContent ?? "").length;
        if (type === "insertParagraph" && last && (!text.trim() || text.endsWith("\n"))) {
          // A second Enter on the empty last line leaves the code block.
          const line = document.createElement("p"), rest = (code.textContent ?? "").replace(/\n$/, "");
          line.append(document.createElement("br"));
          code.after(line);
          if (rest.trim()) code.innerHTML = fill(codeHtml(rest)).slice(5, -6); else code.remove();
          caret(line, 0);
        } else insertCode("\n");
        return true;
      }
      if (type === "insertLineBreak" || !here.collapsed) return false;
      const quote = around("blockquote"), line = around("p,div") ?? quote;
      if (quote && !line?.textContent?.trim()) { leaveQuote(); return true; }
      const heading = around("h1,h2,h3");
      if (heading) {
        const rest = document.createRange();
        rest.setStart(here.startContainer, here.startOffset);
        rest.setEnd(heading, heading.childNodes.length);
        if (rest.toString()) return false;
        // Text after a title is body text.
        const next = document.createElement("p");
        next.append(document.createElement("br"));
        heading.after(next);
        caret(next, 0);
        return true;
      }
      return false;
    }
    if (type !== "deleteContentBackward" || !here.collapsed) return false;
    if (code) { if (!atStart(code)) return false; splitCode(); return true; }
    const item = around("li");
    if (item) {
      if (!atStart(item)) return false;
      if (item.parentElement?.parentElement?.closest("ul,ol,li")) run("outdent");
      else toggleList(item.parentElement?.tagName === "OL" ? "insertOrderedList" : "insertUnorderedList");
      return true;
    }
    const block = around("p,h1,h2,h3");
    if (!block || !atStart(block)) return false;
    if (around("blockquote")) { if (block.previousElementSibling) return false; leaveQuote(); return true; }
    if (block.tagName !== "P") { run("formatBlock", "<p>"); return true; }
    if (block.previousElementSibling?.tagName === "HR") { block.previousElementSibling.remove(); return true; }
    return false;
  }

  const handlers = useRef({ insertData, reshape, travel, emit });
  handlers.current = { insertData, reshape, travel, emit };
  useEffect(() => {
    const node = root.current;
    if (!node || locked) return;
    run("defaultParagraphSeparator", "p");
    run("styleWithCSS", "false");
    function before(event: InputEvent) {
      if (working.current) return;
      const act = handlers.current;
      if (event.inputType === "formatUnderline") event.preventDefault();
      else if (event.inputType === "historyUndo" || event.inputType === "historyRedo") {
        event.preventDefault();
        act.travel(event.inputType === "historyUndo" ? -1 : 1);
      } else if (event.inputType === "insertFromDrop" && event.dataTransfer) {
        event.preventDefault();
        const data = event.dataTransfer, target = event.getTargetRanges()[0];
        if (target) document.getSelection()?.setBaseAndExtent(target.startContainer, target.startOffset, target.endContainer, target.endOffset);
        working.current = true;
        act.insertData(data);
        working.current = false;
        act.emit();
      } else if (!event.isComposing) {
        working.current = true;
        const done = act.reshape(event.inputType);
        working.current = false;
        if (done) { event.preventDefault(); act.emit(); }
      }
    }
    node.addEventListener("beforeinput", before);
    return () => node.removeEventListener("beforeinput", before);
  }, [locked]);

  useEffect(() => { if (autoFocus && !locked) resume(); }, []);

  function shortcut(event: KeyboardEvent): Command | null {
    if (!(event.metaKey || event.ctrlKey)) return null;
    const key = event.key.toLowerCase();
    if (event.altKey) return ({ Digit0: "text", Digit1: "h1", Digit2: "h2", Digit3: "h3", KeyC: "pre" } as Record<string, Command>)[event.code] ?? null;
    if (event.shiftKey) {
      return ({ KeyZ: "redo", KeyX: "strike", Digit7: "numbers", Digit8: "bullets", Digit9: "quote" } as Record<string, Command>)[event.code]
        ?? (key === "z" ? "redo" : key === "x" ? "strike" : null);
    }
    return ({ z: "undo", y: "redo", b: "bold", i: "italic", e: "code", k: "link" } as Record<string, Command>)[key] ?? null;
  }

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (locked || event.nativeEvent.isComposing) return;
    if (menu && found.length && !event.metaKey && !event.ctrlKey && menuKeys(event, found.length, pick, {
      move: setPick, pick: () => choose(found[pick] ?? found[0]), close: () => { armed.current = false; setMenu(null); }
    })) return;
    if (event.altKey && event.key === "F10") {
      event.preventDefault();
      host.current?.querySelector<HTMLElement>('[role="toolbar"] button[tabindex="0"]')?.focus();
      return;
    }
    const command = shortcut(event);
    if (command) { event.preventDefault(); perform(command); return; }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "u") { event.preventDefault(); return; }
    if (event.key === "Tab" && !event.altKey) {
      if (around("pre") && !event.shiftKey) { event.preventDefault(); insertCode("  "); emit("type"); return; }
      // Tab only stays inside while there is a list level to change, so it never traps the keyboard.
      const item = around("li");
      const deep = !!item?.parentElement?.parentElement?.closest("ul,ol,li");
      if (!item || (event.shiftKey ? !deep : !item.previousElementSibling)) return;
      event.preventDefault();
      working.current = true;
      run(event.shiftKey ? "outdent" : "indent");
      working.current = false;
      emit();
      return;
    }
    // Down from a code block that ends the text needs a line to land on.
    const code = event.key === "ArrowDown" ? around("pre") : null;
    if (code && !code.nextElementSibling && selected()?.collapsed) {
      const lead = document.createRange();
      lead.setStart(code, 0);
      lead.setEnd(selected()!.startContainer, selected()!.startOffset);
      if (plainText(code).slice(lead.toString().length).includes("\n")) return;
      event.preventDefault();
      addLine();
    }
  }

  function addLine() {
    const line = document.createElement("p");
    line.append(document.createElement("br"));
    root.current!.append(line);
    root.current!.focus({ preventScroll: true });
    caret(line, 0);
    emit();
  }

  function replace(html: string) {
    const node = root.current;
    if (!node) return;
    node.innerHTML = fill(richTextEditorSanitize(html));
    emit();
  }

  useImperativeHandle(ref, () => ({
    focus: resume,
    getHTML: () => root.current ? serialize(root.current) : "",
    getMarkdown: () => root.current ? richTextEditorToMarkdown(serialize(root.current)) : "",
    getText: () => root.current ? valueOf(serialize(root.current)).text : "",
    setHTML: replace,
    setMarkdown: markdown => replace(richTextEditorFromMarkdown(markdown)),
    clear: () => replace(""),
    undo: () => travel(-1),
    redo: () => travel(1),
    get element() { return root.current; }
  }));

  const listId = editorId + "-blocks";
  const shown = !!menu && found.length > 0 && !locked;
  const tools = { active, able, disabled, mac, controls: editorId, onCommand: perform, onLeave: resume };

  return (
    <div ref={host} className={cx(css.root, className)} data-invalid={invalid || undefined} data-disabled={disabled || undefined}
      style={{ "--min": minHeight + "px", "--max": maxHeight ? maxHeight + "px" : "none" } as CSSProperties}
      onBlur={event => {
        if (host.current?.contains(event.relatedTarget as Node | null)) return;
        armed.current = false;
        setMenu(null);
        root.current?.querySelector("[data-hint]")?.removeAttribute("data-hint");
        if (!linking.current) setSpot(null);
      }}>
      {toolbar === "fixed" && !readOnly && <Tools {...tools} groups={fixedTools} barRef={bar} className={css.bar} />}
      <div ref={root} id={editorId} role="textbox" aria-multiline="true" aria-label={label} aria-describedby={describedBy}
        aria-placeholder={placeholder} aria-invalid={invalid || undefined} aria-readonly={readOnly || undefined}
        aria-disabled={disabled || undefined} aria-controls={shown ? listId : undefined}
        aria-activedescendant={shown ? `${listId}-${(found[pick] ?? found[0]).command}` : undefined}
        tabIndex={disabled ? -1 : 0} contentEditable={!locked} suppressContentEditableWarning dangerouslySetInnerHTML={written}
        className={css.text} data-empty={empty || undefined} data-placeholder={placeholder} spellCheck
        onInput={input} onCompositionEnd={() => { emit("type"); translate(); }} onKeyDown={keys} onFocus={inspect}
        onPointerDown={event => {
          pressing.current = true;
          // Below a last code block or divider there is nothing to click, so a line is added there.
          const last = root.current?.lastElementChild;
          if (locked || event.target !== root.current || !last || !/^(PRE|HR)$/.test(last.tagName) || event.clientY <= last.getBoundingClientRect().bottom) return;
          event.preventDefault();
          addLine();
        }}
        onPaste={event => {
          event.preventDefault();
          if (locked) return;
          working.current = true;
          insertData(event.clipboardData);
          working.current = false;
          emit();
        }}
        onClick={event => {
          // Links open with the modifier while editing, and normally when the text is read-only.
          const anchor = (event.target as HTMLElement).closest("a");
          if (anchor && !locked && (event.metaKey || event.ctrlKey)) window.open(anchor.href, "_blank", "noopener");
        }} />
      <AnimatePresence>
        {spot && !locked && (toolbar === "floating" || link) && (
          <FloatingBar key="bar" {...tools} spot={spot} link={link} narrow={spot.width < (coarse ? 460 : 350)}
            onApply={applyLink} onCloseLink={closeLink} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {shown && menu && (
          <BlockMenu key="menu" id={listId} items={found} index={Math.min(pick, found.length - 1)} spot={menu.spot} room={menu.room}
            onHover={setPick} onPick={choose} />
        )}
      </AnimatePresence>
      <VisuallyHidden role="status">{news}</VisuallyHidden>
    </div>
  );
}

export default RichTextEditor;
