/* UIFrame. MIT licence. */
// The tokenizer behind CodeBlock. Each language is an ordered list of sticky patterns; the first match wins.
// It aims at everyday snippets, not at a full grammar: anything it does not know stays in the text colour.

export type CodeBlockLanguage =
  | "ts" | "tsx" | "js" | "jsx" | "json" | "css" | "html" | "vue" | "bash" | "sh" | "sql" | "yaml" | "text";
export type CodeBlockTokenKind = "comment" | "string" | "number" | "keyword" | "type" | "call" | "property" | "tag";
export type CodeBlockToken = { text: string; kind?: CodeBlockTokenKind };

/** A rule without a kind keeps its text plain. */
type Rule = [CodeBlockTokenKind | null, RegExp];

const quoted = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y;

const markup: Rule[] = [
  ["tag", /<\/?>|<\/[A-Za-z][\w.]*(?=[\s>])|(?<![\w)\]])<[A-Za-z][\w.]*(?=[\s>/])|(?<=[\w"'}\s])\/>/y],
  ["property", /(?<=\s)[A-Za-z][\w-]*(?==["'{])/y],
  // The words between two JSX tags are copy, not code.
  [null, /(?<=[\w"'}/]>)[^<>{}();=|&]+(?=<\/?[A-Za-z]|<\/>|\{)|(?<=\})[^<>{}();=|&]+(?=<\/)/y]
];
const plainScript: Rule[] = [
  ["comment", /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
  ["string", /`(?:\\.|[^`\\])*`/y],
  ["string", quoted],
  ["string", /(?<=(?:[(,=:[!&|?{;]|\breturn)\s*)\/(?![*/\s])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/[\\\n])+\/[a-z]*/y]
];
const words: Rule[] = [
  // After a dot, or before a colon, even a reserved word is just a name.
  ["call", /(?<=[\w$)\]?!]\.)[A-Za-z_$][\w$]*(?=\s*\()/y],
  [null, /(?<=[\w$)\]?!]\.)[A-Za-z_$][\w$]*/y],
  ["property", /(?!default:|(?:true|false|null|undefined):)[A-Za-z_$][\w$]*(?=\??:)/y],
  // The lookahead at the end leaves words such as `type` or `get` plain when they are used as a variable.
  ["keyword", /\b(?:abstract|as|async|await|break|case|catch|class|const|continue|debugger|declare|default|delete|do|else|enum|export|extends|finally|for|from|function|get|if|implements|import|in|infer|instanceof|interface|is|keyof|let|namespace|new|of|override|private|protected|public|readonly|return|satisfies|set|static|super|switch|throw|try|type|typeof|var|void|while|yield|true|false|null|undefined|this)\b(?!\s*[(,)=](?<=\b(?:as|from|get|is|of|set|type)\s*[(,)=]))/y],
  ["number", /\b(?:0x[\da-f_]+|0b[01_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)n?\b/iy],
  ["type", /\b(?:string|number|boolean|bigint|symbol|object|unknown|never|any)\b/y],
  ["call", /[A-Za-z_$][\w$]*(?=\s*(?:<[\w\s[\]|,.<>"']*>)?\()/y],
  ["type", /\b[A-Z][\w$]*\b/y]
];
const script = [...plainScript, ...words], jsx = [...plainScript, ...markup, ...words];

const shell: Rule[] = [
  ["comment", /(?<=^|\s)#[^\n]*/my],
  ["string", quoted],
  ["type", /\$\{[^}\n]*\}|\$\w+/y],
  ["property", /(?<=\s)--?[A-Za-z][\w-]*/y],
  ["property", /\b[A-Za-z_]\w*(?==)/y],
  ["keyword", /(?<![\w./-])(?:if|then|else|elif|fi|for|in|do|done|while|case|esac|function|export|return|set)\b(?![\w./:-])/y],
  ["call", /(?<=^[ \t]*|[|&;][ \t]*|\$\([ \t]*|\b(?:then|do|else|sudo|npx) )[\w@./-]+/my],
  ["number", /(?<![\w./-])\d+\b(?![\w./-])/y]
];

const grammars: Record<Exclude<CodeBlockLanguage, "text" | "html" | "vue">, Rule[]> = {
  ts: script, tsx: jsx, js: jsx, jsx,
  json: [
    ["comment", /\/\/[^\n]*|\/\*[\s\S]*?\*\//y],
    ["property", /"(?:\\.|[^"\\\n])*"(?=\s*:)/y],
    ["string", /"(?:\\.|[^"\\\n])*"/y],
    ["keyword", /\b(?:true|false|null)\b/y],
    ["number", /-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/iy]
  ],
  css: [
    ["comment", /\/\*[\s\S]*?\*\//y],
    ["string", quoted],
    ["keyword", /@[\w-]+|!important/y],
    ["property", /--[\w-]+/y],
    ["property", /[a-z-][\w-]*(?=\s*:(?!:)[^{};]*[;}])|(?<=\(\s*)[a-z][\w-]*(?=\s*:)/y],
    ["number", /#[\da-f]{3,8}\b(?=[^{}]*[;}])/iy],
    ["type", /(?<!\w)[.#][A-Za-z][\w-]*|::?[a-z][\w-]*/y],
    ["call", /[a-z][\w-]*(?=\()/y],
    ["number", /(?<![\w-])[-+]?(?:\d+\.?\d*|\.\d+)(?:%|[a-z]+)?/y],
    ["keyword", /\b(?:and|or|not|only|screen|print)\b(?=[^{};]*\{)/y],
    ["tag", /[a-z][\w-]*(?=[^{};()]*(?:\([^()]*\)[^{};()]*)*\{)/y]
  ],
  bash: shell, sh: shell,
  sql: [
    ["comment", /--[^\n]*|\/\*[\s\S]*?\*\//y],
    ["string", /'(?:''|[^'])*'/y],
    ["type", /\b(?:int|integer|bigint|text|varchar|char|boolean|numeric|decimal|date|timestamptz?|uuid|jsonb?|serial)\b/iy],
    ["keyword", /\b(?:select|from|where|and|or|not|in|is|null|as|on|join|left|right|inner|outer|full|cross|group|order|by|having|limit|offset|insert|into|values|update|set|delete|create|alter|drop|table|index|view|primary|foreign|key|references|unique|default|distinct|union|all|case|when|then|else|end|exists|between|like|ilike|asc|desc|with|returning|true|false)\b/iy],
    ["call", /[a-z_]\w*(?=\()/iy],
    ["type", /"[^"\n]*"/y],
    ["number", /\b\d+(?:\.\d+)?\b/y]
  ],
  yaml: [
    ["comment", /(?<=^|\s)#[^\n]*/my],
    ["property", /(?<=^[ \t]*(?:- +)?)[\w."'/-]+(?=\s*:(?:\s|$))/my],
    ["string", quoted],
    ["type", /(?<=\s)[&*][\w-]+|\$\{\{[^}\n]*\}\}/y],
    ["keyword", /(?<=[:-] +)(?:true|false|null|yes|no|on|off)(?=\s*(?:#|$))/my],
    ["number", /(?<=[:,[-] *)-?\d+(?:\.\d+)?(?=\s*(?:[,\]#]|$))/my]
  ]
};
const insideTag: Rule[] = [
  ["string", quoted],
  ["tag", /<\/?[A-Za-z][\w-]*|\/?>/y],
  ["property", /[A-Za-z_:@#][\w:.-]*/y]
];

function scan(source: string, rules: Rule[]): CodeBlockToken[] {
  const out: CodeBlockToken[] = [];
  let plain = "", at = 0;
  const flush = () => { if (plain) { out.push({ text: plain }); plain = ""; } };
  walk: while (at < source.length) {
    for (const [kind, rule] of rules) {
      rule.lastIndex = at;
      const text = rule.exec(source)?.[0];
      if (!text) continue;
      if (kind) { flush(); out.push({ text, kind }); } else plain += text;
      at += text.length;
      continue walk;
    }
    // Step over a whole word at a time, so no rule can match in the middle of one.
    const word = /[\w$]+|[\s\S]/y;
    word.lastIndex = at;
    const text = word.exec(source)![0];
    plain += text;
    at += text.length;
  }
  flush();
  return out;
}

function tokens(source: string, language: CodeBlockLanguage): CodeBlockToken[] {
  if (language === "html" || language === "vue") {
    return source.split(/(<!--[\s\S]*?-->|<[!/]?[A-Za-z](?:"[^"]*"|'[^']*'|[^>"'])*>)/).flatMap((part, index): CodeBlockToken[] =>
      index % 2 === 0 ? (part ? [{ text: part }] : [])
        : part.startsWith("<!") ? [{ text: part, kind: "comment" }] : scan(part, insideTag));
  }
  // A language this file does not know reads as plain text instead of failing.
  const rules = language === "text" ? undefined : grammars[language];
  return rules ? scan(source, rules) : [{ text: source }];
}

/** The tokens of each line. Tokens are cut at line ends, because every line is its own element. */
export function codeBlockLines(source: string, language: CodeBlockLanguage): CodeBlockToken[][] {
  const lines: CodeBlockToken[][] = [[]];
  for (const token of tokens(source, language)) {
    token.text.split("\n").forEach((text, index) => {
      if (index) lines.push([]);
      if (text) lines[lines.length - 1].push({ text, kind: token.kind });
    });
  }
  return lines;
}
