#!/usr/bin/env node
// UIFrame: finds, reads and installs UIFrame items, from a terminal or, as an MCP server, from a coding agent.
// No dependencies. It reads the public registry over HTTP and sends nothing but item names and, for Pro items, the licence key.
//
//   UIFRAME_LICENSE_KEY        needed for Pro items only. It is sent to https://uiframe.dev and nowhere else.
//   UIFRAME_REGISTRY           address of the UIFrame site, if it is not the one below. https, or http on this machine.
//   UIFRAME_LICENSE_REGISTRY   the same address again, to say that the licence key may go there too
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";

const { version } = JSON.parse(readFileSync(new URL("package.json", import.meta.url), "utf8"));
const site = "https://uiframe.dev";
const home = (process.env.UIFRAME_REGISTRY || site).replace(/\/+$/, "");
const keyHome = "https://uiframe.dev", keySetting = process.env.UIFRAME_LICENSE_REGISTRY;
const sha = text => createHash("sha256").update(text).digest("hex").slice(0, 16);

/** A problem the person or the agent can act on. Anything else is a bug. */
class Problem extends Error {}

// Registry text ends up in a terminal and in an agent's context, so it cannot carry codes that move the cursor or reorder letters.
const clean = text => String(text).replace(/\r\n/g, "\n").replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, "");
const line = text => clean(text).replace(/\s+/g, " ").trim();

/** The full address, if it may be asked. The licence key has a list of its own: our site, or one named on purpose. */
function allowed(address, withKey) {
  const parse = text => { try { return new URL(text); } catch { throw new Problem(`${line(text)} is not a web address. Check UIFRAME_REGISTRY and UIFRAME_LICENSE_REGISTRY.`); } };
  const url = parse(home + address);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && /^(localhost|127\.\d+\.\d+\.\d+|\[::1\])$/.test(url.hostname))) throw new Problem(`${url.origin} is not a secure address. UIFRAME_REGISTRY must start with https://.`);
  if (withKey && url.origin !== keyHome && !(keySetting && url.origin === parse(keySetting).origin)) throw new Problem(`Your licence key was not sent: ${url.origin} is not ${keyHome}. If you trust this address, set UIFRAME_LICENSE_REGISTRY to it.`);
  return url;
}

async function get(address, headers = {}) {
  const url = allowed(address, "Authorization" in headers);
  let answer;
  try { answer = await fetch(url, { headers, signal: AbortSignal.timeout(30_000), redirect: "error" }); }
  catch { throw new Problem(`Could not reach ${home}. Check the connection, or UIFRAME_REGISTRY if you set it.`); }
  if (answer.ok) return answer;
  const said = await answer.json().catch(() => null);
  throw new Problem(typeof said?.message === "string" ? line(said.message).slice(0, 300) : `${home + address} answered ${answer.status}.`);
}

let catalogOnce;
const catalog = () => catalogOnce ??= get("/r/catalog.json").then(answer => answer.json()).then(({ version: release, items }) => ({
  version: line(release),
  items: items.map(item => {
    // These three become addresses, paths and code, so they have to look the part.
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.slug) || !/^\w+$/.test(item.component) || !/^components\/uiframe\/[\w-]+$/.test(item.import)) throw new Problem("The registry sent an item with an unexpected name.");
    return { ...item, title: line(item.title), summary: line(item.summary), category: line(item.category) };
  })
})).catch(error => { catalogOnce = undefined; throw error; });

async function find(slug) {
  const { items } = await catalog(), item = items.find(one => one.slug === slug);
  if (item) return item;
  const close = rank(items, slug.replaceAll("-", " ")).slice(0, 3).map(one => one.slug);
  throw new Problem(`There is no item called "${slug}".${close.length ? ` Close: ${close.join(", ")}.` : ""}`);
}

async function source(item, example = false) {
  const name = item.slug + (example ? "-example" : "");
  if (example && !item.example) throw new Problem(`${item.slug} has no example.`);
  if (item.tier === "free") return (await get(`/r/${name}.json`)).json();
  const key = process.env.UIFRAME_LICENSE_KEY?.trim();
  if (!key) throw new Problem(`${item.slug} is a Pro item. Set UIFRAME_LICENSE_KEY to a UIFrame licence key and try again.`);
  return (await get(`/r/pro/${name}.json`, { Authorization: `Bearer ${key}` })).json();
}

// ---- Search ----

// What people call things, and what the catalog calls them.
const also = { modal: "dialog", popup: "dialog popover", dropdown: "menu select", autocomplete: "combobox", typeahead: "combobox", toggle: "switch", snackbar: "toast", notification: "toast notification", spinner: "progress loading", loader: "loading skeleton", sidebar: "sidebar navigation", table: "table grid", datagrid: "grid table", chart: "chart graph", graph: "chart", login: "sign login", signin: "sign login", auth: "sign login password", upload: "dropzone upload file", billing: "billing plan invoice usage", pricing: "plan pricing", collapse: "accordion disclosure", wizard: "stepper wizard", datepicker: "date calendar", rbac: "roles permissions", chat: "chat thread message", kanban: "kanban board", editor: "editor" };

function rank(items, query) {
  const words = query.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  if (!words.length) return items;
  return items.map(item => {
    const name = `${item.slug} ${item.title}`.toLowerCase(), rest = `${item.summary} ${item.category}`.toLowerCase();
    const has = (text, word) => new RegExp(`\\b${word}`).test(text);
    let score = item.slug === words.join("-") ? 20 : 0;
    for (const word of words) {
      const stem = word.length > 4 ? word.replace(/s$/, "") : word;
      score += has(name, stem) ? 6 : has(rest, stem) ? 2 : (also[word] ?? also[stem] ?? "").split(" ").some(other => other && has(name, other)) ? 4 : 0;
    }
    return { item, score };
  }).filter(one => one.score > 0).sort((a, b) => b.score - a.score).map(one => one.item);
}

async function search({ query = "", category, tier, limit = 12 }) {
  const { items } = await catalog();
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const inScope = rank(items.filter(item => !category || same(item.category, category)), query), found = inScope.filter(item => !tier || item.tier === tier);
  const lines = found.slice(0, limit).map(item => `${item.slug} (${item.tier}, ${item.category}): ${item.summary}`);
  if (!found.length && inScope.length) return `No ${tier} item matches. In the other tier: ${inScope.slice(0, 5).map(item => item.slug).join(", ")}.`;
  if (!found.length) return `Nothing matches. Categories: ${[...new Set(items.map(item => item.category))].sort().join(", ")}.`;
  return `${lines.join("\n")}${found.length > lines.length ? `\n\n${found.length - lines.length} more. Narrow the search or raise the limit.` : ""}`;
}

// ---- Install ----

const lockName = "uiframe.json";
const packages = /^(motion|@hugeicons\/react|@hugeicons\/core-free-icons)@\^\d{1,5}\.\d{1,5}\.\d{1,5}$/;

/** Stops when a link would take a file out of the project, also one that points at nothing yet. */
function inside(project, file) {
  const root = realpathSync(project);
  let at = file, real;
  while (!lstatSync(at, { throwIfNoEntry: false })) at = path.dirname(at);
  try { real = realpathSync(at); } catch { /* A link to nothing. */ }
  if (real !== root && !real?.startsWith(root + path.sep)) throw new Problem(`Nothing was written. ${path.relative(project, at)} is a link to a place outside ${project}.`);
}

/** Where the project keeps UIFrame. An existing install wins, then src/. */
function place(project) {
  if (!existsSync(path.join(project, "package.json"))) throw new Problem(`${project} has no package.json. Run this in the root of a React project.`);
  const choices = ["src/components/uiframe", "components/uiframe"];
  return choices.find(dir => existsSync(path.join(project, dir, lockName))) ?? (existsSync(path.join(project, "src")) ? choices[0] : choices[1]);
}
const lockOf = dir => {
  const file = path.join(dir, lockName);
  try { return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { items: {}, files: {} }; }
  catch { throw new Problem(`${file} is not valid JSON. Restore it, or delete it and add your items again.`); }
};

/**
 * Writes items into a project. A file that was edited since it was installed is never replaced unless `overwrite` is set;
 * then nothing at all is written, so the project cannot end up with half of an update.
 */
async function add({ slugs, project = process.cwd(), overwrite = false, example = false }) {
  project = path.resolve(project);
  const relative = place(project), dir = path.join(project, relative);
  inside(project, path.join(dir, lockName));
  const lock = lockOf(dir), next = new Map(), needs = new Set(), notes = [];
  const items = await Promise.all([...new Set(slugs)].map(find));
  // Bound requests, including examples, and preserve the original order for shared files.
  const requests = items.flatMap(item => [() => source(item), ...(example && item.example ? [() => source(item, true)] : [])]);
  const bundles = [];
  for (let offset = 0; offset < requests.length; offset += 6) {
    const batch = requests.slice(offset, offset + 6);
    bundles.push(...await Promise.all(batch.map(download => download())));
  }
  for (const bundle of bundles) {
    for (const name of bundle.dependencies ?? []) {
      if (!packages.test(name)) throw new Problem(`Nothing was written. The registry asked for a package UIFrame does not use: ${line(name).slice(0, 100)}`);
      needs.add(name);
    }
    for (const file of bundle.files) {
      // The registry names files; only plain names inside our own folder are accepted.
      const name = /^components\/uiframe\/((?:examples\/)?[\w-]+(?:\.module)?\.(?:tsx?|css))$/.exec(file.target)?.[1];
      if (!name) throw new Problem(`The registry sent an unexpected file name: ${file.target}`);
      next.set(name, file.content);
    }
  }
  const write = [], blocked = [];
  for (const [name, content] of next) {
    const file = path.join(dir, name);
    inside(project, file);
    if (!existsSync(file)) { write.push(name); continue; }
    const mine = sha(readFileSync(file, "utf8"));
    if (mine === sha(content)) continue;
    if (overwrite || mine === lock.files[name]) write.push(name);
    else if (name === "tokens.css") notes.push(`tokens.css was edited here and was left alone. Compare it with ${home}/r/uiframe-tokens.json; new items may need new tokens.`);
    else blocked.push(name);
  }
  if (blocked.length) throw new Problem(`Nothing was written. These files were changed in this project and would be replaced:\n${blocked.map(name => `  ${relative}/${name}`).join("\n")}\nKeep a copy and run again with overwrite, or leave them as they are.`);
  const { version: release } = await catalog();
  for (const name of write) {
    mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    writeFileSync(path.join(dir, name), next.get(name));
  }
  for (const [name, content] of next) if (write.includes(name) || sha(readFileSync(path.join(dir, name), "utf8")) === sha(content)) lock.files[name] = sha(content);
  for (const item of items) lock.items[item.slug] = { version: release, hash: item.hash, ...(example || lock.items[item.slug]?.example ? { example: true } : {}) };
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, lockName), JSON.stringify(lock, null, 2) + "\n");

  const manifest = JSON.parse(readFileSync(path.join(project, "package.json"), "utf8")), have = { ...manifest.devDependencies, ...manifest.dependencies };
  const missing = [...needs].filter(name => !have[name.slice(0, name.lastIndexOf("@"))]).sort();
  const manager = existsSync(path.join(project, "pnpm-lock.yaml")) ? "pnpm add" : existsSync(path.join(project, "yarn.lock")) ? "yarn add" : ["bun.lock", "bun.lockb"].some(name => existsSync(path.join(project, name))) ? "bun add" : "npm install";
  if (have.react && Number(/\d+/.exec(have.react)?.[0]) < 19) notes.push(`This project uses React ${have.react}. UIFrame needs React 19.`);
  return [
    `${items.map(item => item.slug).join(", ")}: ${write.length} file${write.length === 1 ? "" : "s"} written to ${relative}/, ${next.size - write.length} already in place.`,
    missing.length ? `Install the packages it needs:\n  ${manager} ${missing.join(" ")}` : "",
    `Import from ${relative.startsWith("src/") ? "src/" : "the project root"}:\n${items.map(item => `  import { ${item.component} } from "./${item.import}";`).join("\n")}`,
    'Import once in the app entry file in the same folder:\n  import "./components/uiframe/tokens.css";',
    ...notes
  ].filter(Boolean).join("\n\n");
}

async function update({ project = process.cwd(), overwrite = false }) {
  const lock = lockOf(path.join(path.resolve(project), place(path.resolve(project)))), { items, version: release } = await catalog();
  const mine = Object.keys(lock.items);
  if (!mine.length) throw new Problem("No UIFrame items are installed in this project.");
  const old = mine.filter(slug => { const item = items.find(one => one.slug === slug); return item && item.hash !== lock.items[slug].hash; });
  if (!old.length) return `Everything is up to date with ${release}.`;
  const [withExample, plain] = [old.filter(slug => lock.items[slug].example), old.filter(slug => !lock.items[slug].example)];
  // One call when it can be, so a blocked file stops the whole update.
  const parts = [];
  if (withExample.length) parts.push(await add({ slugs: old, project, overwrite, example: true }));
  else if (plain.length) parts.push(await add({ slugs: plain, project, overwrite }));
  return parts.join("\n\n");
}

async function about({ slug, include_source: withSource = false }) {
  const item = await find(slug), page = await (await get(`/docs/${item.slug}.md`)).text();
  if (!withSource) return page;
  const bundle = await source(item), own = path.basename(item.import);
  // The item's own files. What it shares with other items is listed, not printed.
  const main = bundle.files.filter(file => path.basename(file.target).startsWith(own));
  return `${page}\n## Source\n\n${main.map(file => `${file.target}\n\n\`\`\`${file.target.endsWith(".css") ? "css" : "tsx"}\n${file.content}\n\`\`\``).join("\n\n")}\n\nShared files it also installs: ${bundle.files.filter(file => !main.includes(file)).map(file => path.basename(file.target)).join(", ")}\n`;
}

// ---- MCP over stdio: one JSON-RPC message per line ----

const text = (description, more = {}) => ({ type: "string", description, ...more });
const flag = description => ({ type: "boolean", description, default: false });
const tools = [
  { name: "search_components", run: search, title: "Search UIFrame", annotations: { readOnlyHint: true },
    description: "Search UIFrame, a catalog of React 19 components and blocks for SaaS products. Returns item names with a one-line summary. Leave the query empty to browse.",
    properties: { query: text("What the UI does, for example \"date range\" or \"invite people\""), category: text("Only this category, for example Inputs, Data, AI, Charts, Blocks"), tier: text("Only free or only Pro items", { enum: ["free", "pro"] }), limit: { type: "integer", minimum: 1, maximum: 100, default: 12 } } },
  { name: "get_component", run: about, title: "Read a UIFrame item", annotations: { readOnlyHint: true },
    description: "Read one item: install command, prop types, packages and a working example. Read this before using an item. include_source adds its code; Pro source needs a licence key.",
    properties: { slug: text("Item name from search_components, for example date-range-picker"), include_source: flag("Also return the item's own source files") }, required: ["slug"] },
  { name: "add_components", run: input => add({ ...input, project: input.project_dir }), title: "Install UIFrame items", annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    description: "Write items and every file they share into a React project, under components/uiframe. Files edited in the project are never replaced unless overwrite is true. Returns the npm install command to run next. Pro items need UIFRAME_LICENSE_KEY in this server's environment.",
    properties: { slugs: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 50, description: "Item names" }, project_dir: text("Absolute path of the project root, the folder with package.json"), example: flag("Also install the catalog preview of each item under examples/"), overwrite: flag("Replace files that were edited in the project. Ask the user first.") }, required: ["slugs", "project_dir"] },
  { name: "update_components", run: input => update({ ...input, project: input.project_dir }), title: "Update UIFrame items", annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
    description: "Bring the installed items to the current version. Stops without writing anything when a file was edited in the project, unless overwrite is true.",
    properties: { project_dir: text("Absolute path of the project root"), overwrite: flag("Replace files that were edited in the project. Ask the user first.") }, required: ["project_dir"] }
];

/** Checks arguments against the small part of JSON Schema the tools use. */
function wrong(tool, input) {
  for (const name of tool.required ?? []) if (input[name] === undefined) return `${name} is missing.`;
  for (const [name, value] of Object.entries(input)) {
    const rule = tool.properties[name];
    if (!rule) return `${name} is not an option of ${tool.name}.`;
    const fits = rule.type === "array" ? Array.isArray(value) && value.length >= rule.minItems && value.length <= rule.maxItems && value.every(one => typeof one === "string")
      : rule.type === "integer" ? Number.isInteger(value) && value >= rule.minimum && value <= rule.maximum : typeof value === rule.type;
    if (!fits || (rule.enum && !rule.enum.includes(value))) return `${name} has a value this tool cannot use.`;
  }
  if (input.project_dir !== undefined && !path.isAbsolute(input.project_dir)) return "project_dir must be an absolute path.";
}

const spoken = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
async function answer({ method, params = {} }) {
  if (method === "initialize") return {
    protocolVersion: spoken.includes(params.protocolVersion) ? params.protocolVersion : spoken[0],
    capabilities: { tools: {} }, serverInfo: { name: "uiframe", title: "UIFrame", version },
    instructions: "UIFrame is a catalog of React components installed as source. Search first, read an item's props with get_component, then install it with add_components and run the npm command it returns."
  };
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: tools.map(({ name, title, description, annotations, properties, required }) => ({ name, title, description, annotations, inputSchema: { type: "object", properties, ...(required ? { required } : {}), additionalProperties: false } })) };
  if (method === "tools/call") {
    const tool = tools.find(one => one.name === params.name);
    if (!tool) throw { code: -32602, message: `Unknown tool: ${params.name}` };
    const said = (words, isError = false) => ({ content: [{ type: "text", text: clean(words) }], isError });
    const problem = wrong(tool, params.arguments ?? {});
    if (problem) return said(problem, true);
    try { return said(await tool.run(params.arguments ?? {})); }
    catch (error) { if (error instanceof Problem) return said(error.message, true); console.error(error); return said(`UIFrame could not finish: ${error.message}`, true); }
  }
  throw { code: -32601, message: `Unknown method: ${method}` };
}

function serve() {
  const send = message => process.stdout.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n");
  // Calls that write run one after another, so two installs cannot mix.
  let turn = Promise.resolve();
  createInterface({ input: process.stdin }).on("line", line => {
    if (!line.trim()) return;
    let message;
    try { message = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: "Not JSON" } }); }
    if (message?.id === undefined || !message.method) return;
    turn = turn.then(() => answer(message)).then(result => send({ id: message.id, result }), error => send({ id: message.id, error: { code: error.code ?? -32603, message: error.message } }));
  });
}

// ---- Command line ----

const help = `UIFrame ${version}

  uiframe search <words>        find items (--category, --tier free|pro)
  uiframe info <name>           props, packages and an example (--source for the code)
  uiframe add <name…>           install items (--example, --overwrite, --cwd <dir>)
  uiframe update                bring installed items up to date (--overwrite, --cwd <dir>)
  uiframe skill                 install the agent skill in this project (--overwrite, --cwd <dir>)
  uiframe mcp                   run as an MCP server

Pro items need UIFRAME_LICENSE_KEY.`;

async function main([command, ...rest]) {
  const options = {}, words = [];
  for (let i = 0; i < rest.length; i++) {
    const name = rest[i].startsWith("--") ? rest[i].slice(2) : null;
    if (!name) words.push(rest[i]);
    else if (["category", "tier", "cwd"].includes(name)) options[name] = rest[++i] ?? (() => { throw new Problem(`--${name} needs a value.`); })();
    else if (["example", "overwrite", "source"].includes(name)) options[name] = true;
    else throw new Problem(`Unknown option --${name}.\n\n${help}`);
  }
  const project = path.resolve(options.cwd ?? "."), need = () => { if (!words.length) throw new Problem(help); };
  if (command === "mcp") return serve();
  if (command === "search") return search({ query: words.join(" "), category: options.category, tier: options.tier, limit: 30 });
  if (command === "info") { need(); return about({ slug: words[0], include_source: options.source }); }
  if (command === "add") { need(); return add({ slugs: words, project, overwrite: options.overwrite, example: options.example }); }
  if (command === "update") return update({ project, overwrite: options.overwrite });
  if (command === "skill") {
    const { files } = await (await get("/r/uiframe-skill.json")).json(), write = new Map(), edited = [];
    for (const file of files) {
      if (!/^~\/\.(claude|agents)\/skills\/uiframe\/SKILL\.md$/.test(file.target)) throw new Problem(`The registry sent an unexpected file name: ${file.target}`);
      const name = file.target.slice(2), target = path.join(project, name);
      inside(project, target);
      write.set(name, file.content);
      if (existsSync(target) && readFileSync(target, "utf8") !== file.content) edited.push(name);
    }
    if (edited.length && !options.overwrite) throw new Problem(`Nothing was written. These files are different here and would be replaced:\n${edited.map(name => `  ${name}`).join("\n")}\nKeep a copy and run again with --overwrite, or leave them as they are.`);
    for (const [name, content] of write) {
      mkdirSync(path.dirname(path.join(project, name)), { recursive: true });
      writeFileSync(path.join(project, name), content);
    }
    return `Wrote ${[...write.keys()].join(" and ")}.`;
  }
  return help;
}

main(process.argv.slice(2)).then(said => { if (said) console.log(clean(said)); }, error => {
  console.error(error instanceof Problem ? clean(error.message) : error);
  process.exitCode = 1;
});
