"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { RichTextEditor, richTextEditorFromMarkdown, type RichTextEditorValue } from "../RichTextEditor";
import css from "./RichTextEditor.module.css";

const draft = `# Moving the customer list

The old workbook closes on **Thursday at 18:00**. Everyone who edits it should read the [import guide](https://example.com/import) first.

## Before you start

- Close every open row
- Rename \`Phone 2\` to \`Mobile\`

\`\`\`
id,name,email,mobile
1042,Ines Okafor,ines@example.com,
\`\`\`

> Leave empty cells empty. A dash is imported as text.`;

export default function RichTextEditorDemo() {
  const [doc, setDoc] = useState<Pick<RichTextEditorValue, "html" | "markdown">>({ html: "", markdown: draft });
  const [output, setOutput] = useState("markdown");
  return (
    <div className={css.stack}>
      <RichTextEditor label="Guide" defaultMarkdown={draft} minHeight={220}
        onChange={(html, value) => setDoc({ html, markdown: value.markdown })} />
      <p className={css.note}>Select text to format it, or type / on an empty line to add a block.</p>
      <section className={css.output} aria-label="Output">
        <div className={css.choice}>
          <Segmented label="Output format" value={output} onChange={setOutput}
            options={[{ value: "markdown", label: "Markdown" }, { value: "html", label: "HTML" }]} />
        </div>
        <pre tabIndex={0} aria-label={output === "html" ? "HTML" : "Markdown"}>{output === "html" ? doc.html || richTextEditorFromMarkdown(doc.markdown) : doc.markdown}</pre>
      </section>
      <RichTextEditor label="Comment" toolbar="fixed" placeholder="Add a comment" minHeight={84} />
    </div>
  );
}
