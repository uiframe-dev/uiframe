# Code block

Show source code with light syntax colour, line numbers, marked lines and a copy button.

- Name: `code-block`
- Tier: free, MIT licence
- Category: Data, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 16, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add code-block
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/code-block.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { CodeBlock } from "@/components/uiframe/CodeBlock";
```

## Props

```ts
type CodeBlockProps = {
  code: string;
  language?: CodeBlockLanguage;
  /** Shown in the header, before the language. */
  filename?: string;
  lineNumbers?: boolean;
  /** Number of the first line, when the code is an excerpt. */
  startLine?: number;
  /** Lines to mark, in the numbering on screen: [3, [6, 9]]. */
  highlight?: readonly (number | readonly [number, number])[];
  /** Longer code collapses to this many lines with a "Show all" button. */
  maxLines?: number;
  /** Starts with long lines wrapped. When lines are too long to fit, the header has a button that switches it. */
  wrap?: boolean;
  onCopy?: (code: string) => void;
  /** Drops the edge and background, for use inside another surface. */
  flush?: boolean;
  className?: string;
};

type CodeBlockLanguage =
  | "ts" | "tsx" | "js" | "jsx" | "json" | "css" | "html" | "vue" | "bash" | "sh" | "sql" | "yaml" | "text";
```

## Example

Runs as it is after `add code-block --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { CodeBlock, type CodeBlockLanguage } from "@/components/uiframe/CodeBlock";
import { Segmented } from "@/components/uiframe/Field";
import css from "./CodeBlock.module.css";

const samples: Record<string, { filename: string; language: CodeBlockLanguage; code: string; highlight?: [number, number][] }> = {
  tsx: { filename: "SaveButton.tsx", language: "tsx", highlight: [[9, 12]], code: `import { useState } from "react";
import { Button } from "@/components/uiframe/Button";

type Props = { onSave: () => Promise<void> };

export function SaveButton({ onSave }: Props) {
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try { await onSave(); } finally { setSaving(false); }
  }

  // The button keeps its width while it loads.
  return (
    <Button variant="primary" loading={saving} onClick={save}>
      Save changes
    </Button>
  );
}` },
  css: { filename: "panel.css", language: "css", code: `/* Panels share one edge and one radius. */
.panel {
  padding: 16px 20px;
  border: 1px solid var(--uf-line);
  border-radius: var(--uf-r-panel);
}

@media (max-width: 640px) {
  .panel:not(.flush) { padding: 12px; }
}` },
  html: { filename: "form.html", language: "html", code: `<!-- A label always names its field. -->
<form action="/customers" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required>
  <button type="submit">Add customer</button>
</form>` },
  json: { filename: "customer.json", language: "json", code: `{
  "id": "cus_2041",
  "name": "Linden Bakery",
  "active": true,
  "balance": 128.5,
  "tags": ["wholesale", "weekly"],
  "closedAt": null
}` },
  bash: { filename: "setup.sh", language: "bash", code: `# Install, then check the kit
npm install
npm run check:kit && npm run typecheck
export NODE_ENV="production"
node scripts/build.mjs --out ./dist --minify` }
};

export default function CodeBlockDemo() {
  const [kind, setKind] = useState("tsx");
  const sample = samples[kind];
  return (
    <div className={css.demo}>
      <Segmented label="Language" value={kind} onChange={setKind} options={Object.keys(samples).map(value => ({ value, label: value }))} />
      <CodeBlock key={kind} code={sample.code} filename={sample.filename} language={sample.language} highlight={sample.highlight} lineNumbers maxLines={14} />
      <CodeBlock code="npm run new -- StatusPill" language="bash" />
    </div>
  );
}
```
