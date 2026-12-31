"use client";

import { useState } from "react";
import { CodeBlock, type CodeBlockLanguage } from "../CodeBlock";
import { Segmented } from "../Field";
import css from "./CodeBlock.module.css";

const samples: Record<string, { filename: string; language: CodeBlockLanguage; code: string; highlight?: [number, number][] }> = {
  tsx: { filename: "SaveButton.tsx", language: "tsx", highlight: [[9, 12]], code: `import { useState } from "react";
import { Button } from "../Button";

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
