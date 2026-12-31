# Rich text editor

Formatted notes and comments with a toolbar, shortcuts and clean HTML in and out.

- Name: `rich-text-editor`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add rich-text-editor
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/rich-text-editor.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { RichTextEditor } from "@/components/uiframe/RichTextEditor";
```

## Props

```ts
type RichTextEditorProps = {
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

type RichTextEditorValue = { html: string; readonly markdown: string; readonly text: string; empty: boolean };

type RichTextEditorHistory = { canUndo: boolean; canRedo: boolean };

type RichTextEditorHandle = {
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
```

## Example

Runs as it is after `add rich-text-editor --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { RichTextEditor, richTextEditorFromMarkdown, type RichTextEditorValue } from "@/components/uiframe/RichTextEditor";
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
```
