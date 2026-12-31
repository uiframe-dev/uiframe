/* UIFrame. MIT licence. */
// Reading and writing the editor's content: clean HTML, Markdown and plain text. No React in here.

export const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const dropped = new Set([
  "SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH", "HEAD", "TITLE", "META", "LINK",
  "FORM", "INPUT", "SELECT", "TEXTAREA", "BUTTON", "IMG", "VIDEO", "AUDIO", "CANVAS"
]);
const blockTags =
  "P,DIV,H1,H2,H3,H4,H5,H6,UL,OL,LI,BLOCKQUOTE,PRE,SECTION,ARTICLE,HEADER,FOOTER,MAIN,ASIDE,NAV,FIGURE,FIGCAPTION,TABLE,THEAD,TBODY,TFOOT,TR,HR,DL,DT,DD,ADDRESS";
const blockSet = new Set(blockTags.split(","));

/** Returns a safe link target, or null. Bare addresses get a scheme: "example.com/docs", "ana@example.com". */
export function richTextEditorUrl(input: string): string | null {
  // Control characters and spaces are removed first: browsers ignore them inside "java\nscript:".
  const text = input.replace(/[\u0000-\u0020\u007f-\u00a0]/g, "");
  if (!text) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(text)) return text;
  if (/^(#|\/(?!\/)|\.{1,2}\/)/.test(text)) return text;
  if (/^[^\s@/:]+@[^\s@/:]+\.[a-z]{2,}$/i.test(text)) return "mailto:" + text;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#].*)?$/i.test(text)) return "https://" + text;
  return null;
}

/** The text of a block with its line breaks. A single trailing break only holds the last line open, so it is dropped. */
export function plainText(node: Node): string {
  let text = "";
  const read = (parent: Node) => parent.childNodes.forEach(child => {
    if (child.nodeType === Node.TEXT_NODE) text += child.textContent ?? "";
    else if (child.nodeName === "BR") text += "\n";
    else {
      if (blockSet.has(child.nodeName) && text && !text.endsWith("\n")) text += "\n";
      read(child);
    }
  });
  read(node);
  return text.replace(/\u200b/g, "").replace(/\r/g, "").replace(/\n$/, "");
}

// Everything is rebuilt as a string from known tags and escaped text, so nothing unknown can pass through.
function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escape((node.textContent ?? "").replace(/\u200b/g, "").replace(/\u00a0/g, " ").replace(/[ \t]*[\r\n][ \t\r\n]*/g, " "));
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return "";
  const element = node as HTMLElement, tag = element.tagName.toUpperCase();
  if (dropped.has(tag)) return "";
  if (tag === "BR") return "<br>";
  let html = Array.from(element.childNodes, inline).join("");
  if (!html) return "";
  const { fontWeight, fontStyle, textDecorationLine, textDecoration } = element.style ?? {};
  const heavy = fontWeight === "bold" || Number(fontWeight) >= 600;
  const light = fontWeight === "normal" || (!!fontWeight && Number(fontWeight) < 600);
  if (tag === "CODE" || tag === "KBD" || tag === "SAMP") html = `<code>${html}</code>`;
  if (/^(S|STRIKE|DEL)$/.test(tag) || /line-through/.test(textDecorationLine || textDecoration || "")) html = `<s>${html}</s>`;
  if ((/^(I|EM)$/.test(tag) && fontStyle !== "normal") || fontStyle === "italic") html = `<em>${html}</em>`;
  if ((/^(B|STRONG)$/.test(tag) && !light) || heavy) html = `<strong>${html}</strong>`;
  if (tag === "A") {
    const href = richTextEditorUrl(element.getAttribute("href") ?? "");
    if (href) html = `<a href="${escape(href)}">${html}</a>`;
  }
  return html;
}

// Repeated marks from nested or neighbouring tags collapse into one. Safe on strings because all text is escaped.
const tidy = (html: string) => html
  .replace(/<(strong|em|s|code)>((?:<(?:strong|em|s|code)>)*)<\1>([^<]*)<\/\1>((?:<\/(?:strong|em|s|code)>)*)<\/\1>/g, "<$1>$2$3$4</$1>")
  .replace(/<\/(strong|em|s|code)><\1>/g, "")
  .replace(/^ +/, "")
  .replace(/(<br>)+$/, "");

/** The HTML parser drops a line break right after <pre>, so a leading one is written twice. */
export const codeHtml = (text: string) => `<pre>${text.startsWith("\n") ? "\n" : ""}${escape(text)}</pre>`;

const holdsBlocks = (element: Element) => !!element.querySelector(blockTags);

function listHtml(element: Element): string {
  const tag = element.tagName.toLowerCase();
  const items: string[] = [];
  for (const child of Array.from(element.children)) {
    if (/^(UL|OL)$/.test(child.tagName)) {
      // Browsers nest lists straight inside lists; the valid place is the item above.
      const nested = listHtml(child);
      if (items.length) items[items.length - 1] += nested; else items.push(nested);
    } else if (!dropped.has(child.tagName.toUpperCase())) {
      let text = "", nested = "";
      const read = (parent: Node) => parent.childNodes.forEach(node => {
        if (node instanceof Element && /^(UL|OL)$/.test(node.tagName)) nested += listHtml(node);
        else if (node instanceof Element && blockSet.has(node.tagName)) { if (text) text += "<br>"; read(node); }
        else text += inline(node);
      });
      read(child);
      items.push(tidy(text) + nested);
    }
  }
  return items.length ? `<${tag}>${items.map(item => `<li>${item}</li>`).join("")}</${tag}>` : "";
}

function blocks(parent: Node): string {
  let html = "", run = "";
  const flush = () => {
    if (run.trim()) html += `<p>${tidy(run)}</p>`;
    run = "";
  };
  for (const node of Array.from(parent.childNodes)) {
    if (!(node instanceof Element)) { run += inline(node); continue; }
    const tag = node.tagName.toUpperCase();
    if (dropped.has(tag)) continue;
    if (!blockSet.has(tag)) {
      if (holdsBlocks(node)) { flush(); html += blocks(node); } else run += inline(node);
      continue;
    }
    flush();
    if (tag === "UL" || tag === "OL") html += listHtml(node);
    else if (tag === "BLOCKQUOTE") { const inner = blocks(node); if (inner) html += `<blockquote>${inner}</blockquote>`; }
    else if (tag === "PRE") html += codeHtml(plainText(node));
    else if (tag === "HR") html += "<hr>";
    else if (/^H[1-6]$/.test(tag)) {
      const inner = tidy(inline(node)).replace(/<\/?strong>/g, ""), level = "h" + Math.min(3, Number(tag[1]));
      if (inner.trim()) html += `<${level}>${inner}</${level}>`;
    }
    else if (tag === "TR") html += `<p>${tidy(Array.from(node.children, cell => inline(cell).trim()).filter(Boolean).join(" · "))}</p>`;
    else if (tag === "LI") html += `<ul>${`<li>${tidy(inline(node))}</li>`}</ul>`;
    else if (holdsBlocks(node)) html += blocks(node);
    else html += `<p>${tidy(inline(node))}</p>`;
  }
  flush();
  return html;
}

/** Keeps only the tags the editor knows and drops every attribute except safe link targets. Browser only. */
export function richTextEditorSanitize(html: string): string {
  return blocks(new DOMParser().parseFromString(html, "text/html").body);
}

/** Empty blocks need a line break inside, or the caret cannot stand in them. A code block always ends in one. */
export const blank = "<p><br></p>";
export const fill = (html: string) => (html || blank).replace(/<(p|li|h1|h2|h3)><\/\1>/g, "<$1><br></$1>").replace(/<\/pre>/g, "<br></pre>");

export function serialize(root: HTMLElement): string {
  const html = blocks(root);
  const said = root.textContent?.replace(/\u200b/g, "").trim() || root.querySelector("hr");
  return said ? html.replace(/(<p><\/p>)+$/, "") : "";
}

/* ---------------------------------------------------------------- Markdown out */

const marks: Record<string, string> = { STRONG: "**", EM: "*", S: "~~" };

function inlineMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return (node.textContent ?? "").replace(/[\\`*[\]]|~~|(?<![A-Za-z0-9])_|_(?![A-Za-z0-9])/g, "\\$&");
  }
  if (node.nodeName === "BR") return "  \n";
  const inner = Array.from(node.childNodes, inlineMarkdown).join("");
  if (node.nodeName === "CODE") {
    const text = node.textContent ?? "", fence = text.includes("`") ? "``" : "`", pad = fence.length > 1 ? " " : "";
    return fence + pad + text + pad + fence;
  }
  if (node.nodeName === "A") return `[${inner}](${(node as Element).getAttribute("href")})`;
  const mark = marks[node.nodeName];
  if (!mark || !inner.trim()) return inner;
  // A mark may not open or close on a space, so spaces move outside it.
  const [, before, text, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner)!;
  return before + mark + text + mark + after;
}

// Text that would read as a list, heading or quote at the start of a line is escaped.
const guard = (text: string) => text.replace(/^(#{1,6} |[-+] |>|\d+[.)] )/gm, found => found.replace(/[#\-+>.)]/, "\\$&"));

function blockMarkdown(node: Element): string {
  switch (node.tagName) {
    case "H1": case "H2": case "H3": return "#".repeat(Number(node.tagName[1])) + " " + inlineMarkdown(node).replace(/ *\n/g, " ");
    case "HR": return "---";
    case "PRE": {
      const text = plainText(node), fence = text.includes("```") ? "````" : "```";
      return `${fence}\n${text}\n${fence}`;
    }
    case "BLOCKQUOTE": return Array.from(node.children, blockMarkdown).join("\n\n").replace(/^/gm, "> ").replace(/^> $/gm, ">");
    case "UL": case "OL": return Array.from(node.children, (item, index) => {
      const sign = node.tagName === "UL" ? "- " : `${index + 1}. `;
      const nested = Array.from(item.children).filter(child => /^(UL|OL)$/.test(child.tagName));
      const own = Array.from(item.childNodes).filter(child => !nested.includes(child as Element)).map(inlineMarkdown).join("");
      const rest = nested.map(list => "\n" + blockMarkdown(list)).join("");
      return sign + (guard(own) + rest).replace(/\n/g, "\n" + " ".repeat(sign.length));
    }).join("\n");
    default: return guard(inlineMarkdown(node));
  }
}

/** Turns the editor's HTML (or any HTML, cleaned first) into Markdown. Browser only. */
export function richTextEditorToMarkdown(html: string): string {
  const body = new DOMParser().parseFromString(richTextEditorSanitize(html), "text/html").body;
  return Array.from(body.children, blockMarkdown).join("\n\n");
}

/* ---------------------------------------------------------------- Markdown in */

function parseInline(source: string): string {
  // Finished pieces are parked behind private characters, so later rules cannot reach inside them.
  const parked: string[] = [];
  const park = (html: string) => `\ue000${parked.push(html) - 1}\ue001`;
  let text = source
    .replace(/(`+) ?(.+?) ?\1(?!`)/g, (_, __, code: string) => park(`<code>${escape(code)}</code>`))
    .replace(/\\([\\`*_{}[\]()#+\-.!>~|])/g, (_, sign: string) => park(escape(sign)));
  text = escape(text)
    .replace(/\[([^\]]+)\]\(\s*([^\s)]+)(?:\s+&quot;.*?&quot;)?\s*\)/g, (whole, label: string, target: string) => {
      const href = richTextEditorUrl(target.replace(/&amp;/g, "&"));
      return href ? park(`<a href="${escape(href)}">`) + label + park("</a>") : whole;
    })
    .replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, (_, href: string) => park(`<a href="${href}">${href}</a>`))
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "<strong>$2</strong>")
    .replace(/(?<![\w*])\*(?=\S)([\s\S]*?\S)\*(?!\*)/g, "<em>$1</em>")
    .replace(/(?<!\w)_(?=\S)([\s\S]*?\S)_(?!\w)/g, "<em>$1</em>")
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, "<s>$1</s>")
    .replace(/(?: {2,}|\\)\n/g, "<br>")
    .replace(/\s*\n\s*/g, " ");
  while (/\ue000\d+\ue001/.test(text)) text = text.replace(/\ue000(\d+)\ue001/g, (_, index: string) => parked[Number(index)]);
  return text.trim();
}

const listLine = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const ruleLine = /^ {0,3}([-*_])(?: *\1){2,} *$/;

function parseList(lines: string[]): string {
  // Each line belongs to the closest line above it that is indented less.
  type Item = { text: string; ordered: boolean; depth: number; children: Item[] };
  const top: Item[] = [], open: Item[] = [];
  for (const line of lines) {
    const found = listLine.exec(line);
    if (!found) { if (open.length) open[open.length - 1].text += "\n" + line.trim(); continue; }
    const item: Item = { text: found[3], ordered: /\d/.test(found[2]), depth: found[1].replace(/\t/g, "    ").length, children: [] };
    while (open.length && open[open.length - 1].depth >= item.depth) open.pop();
    (open.length ? open[open.length - 1].children : top).push(item);
    open.push(item);
  }
  const write = (items: Item[]): string => {
    let html = "";
    items.forEach((item, index) => {
      const tag = item.ordered ? "ol" : "ul";
      if (!index || items[index - 1].ordered !== item.ordered) html += `<${tag}>`;
      html += `<li>${parseInline(item.text)}${write(item.children)}</li>`;
      if (index === items.length - 1 || items[index + 1].ordered !== item.ordered) html += `</${tag}>`;
    });
    return html;
  };
  return write(top);
}

/** Turns Markdown into the editor's HTML: headings, nested lists, quotes, fenced code, rules and inline marks. */
export function richTextEditorFromMarkdown(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  let html = "", index = 0;
  const starts = (line: string) => /^ {0,3}(#{1,6}\s|>|`{3,}|~{3,})/.test(line) || listLine.test(line) || ruleLine.test(line);
  while (index < lines.length) {
    const line = lines[index];
    const fence = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    const heading = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (!line.trim()) index++;
    else if (fence) {
      const code: string[] = [];
      while (++index < lines.length && !lines[index].trim().startsWith(fence)) code.push(lines[index]);
      index++;
      html += codeHtml(code.join("\n"));
    }
    else if (heading) { const level = Math.min(3, heading[1].length); html += `<h${level}>${parseInline(heading[2])}</h${level}>`; index++; }
    else if (ruleLine.test(line)) { html += "<hr>"; index++; }
    else if (/^ {0,3}>/.test(line)) {
      const quoted: string[] = [];
      while (index < lines.length && /^ {0,3}>/.test(lines[index])) quoted.push(lines[index++].replace(/^ {0,3}> ?/, ""));
      html += `<blockquote>${richTextEditorFromMarkdown(quoted.join("\n"))}</blockquote>`;
    }
    else if (listLine.test(line)) {
      const list: string[] = [];
      while (index < lines.length && (listLine.test(lines[index]) || /^\s+\S/.test(lines[index]) || (!lines[index].trim() && listLine.test(lines[index + 1] ?? "")))) {
        if (lines[index].trim()) list.push(lines[index]);
        index++;
      }
      html += parseList(list);
    }
    else {
      const text = [line];
      while (++index < lines.length && lines[index].trim() && !starts(lines[index])) text.push(lines[index]);
      html += `<p>${parseInline(text.join("\n"))}</p>`;
    }
  }
  return html;
}

/** Whether pasted plain text is worth reading as Markdown rather than as lines. */
export const looksLikeMarkdown = (text: string) =>
  /^ {0,3}(#{1,3} \S|[-*+] \S|\d+\. \S|> ?\S|```)/m.test(text) || /\*\*\S[^\n]*\S\*\*|\[[^\]\n]+\]\(https?:[^)\s]+\)/.test(text);
