/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, SourceCodeIcon, TextWrapIcon } from "@hugeicons/core-free-icons";
import { ActionSwapFace } from "./ActionSwapFace";
import { Button } from "./Button";
import { codeBlockLines, type CodeBlockLanguage } from "./CodeBlockTokens";
import { CopyButton } from "./CopyButton";
import { cx, glyph, springs, useReducedMotion } from "./core";
import css from "./CodeBlock.module.css";

export type { CodeBlockLanguage } from "./CodeBlockTokens";

export type CodeBlockProps = {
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

// Both match the stylesheet: the height of one line and the padding above the first.
const lineHeight = 20, inset = 14;
// Collapsed code ends halfway through the next line, which shows that more follows.
const peek = lineHeight / 2 + 2;

export function CodeBlock({
  code, language = "tsx", filename, lineNumbers = false, startLine = 1, highlight, maxLines, wrap = false,
  onCopy, flush = false, className
}: CodeBlockProps) {
  const id = useId();
  const calm = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const [wrapped, setWrapped] = useState(wrap);
  const [wide, setWide] = useState(false);
  const pane = useRef<HTMLPreElement>(null);
  useEffect(() => setWrapped(wrap), [wrap]);

  const source = code.replace(/\r\n/g, "\n").replace(/\n+$/, "");
  const lines = useMemo(() => codeBlockLines(source, language), [source, language]);
  const marked = (line: number) =>
    highlight?.some(entry => typeof entry === "number" ? entry === line : line >= entry[0] && line <= entry[1]) ?? false;
  const collapsible = maxLines !== undefined && lines.length > maxLines;

  // Long lines are cut at the edge, so the wrap button appears only while there is something to wrap.
  useEffect(() => {
    const node = pane.current;
    if (!node || wrapped) return;
    const measure = () => setWide(node.scrollWidth > node.clientWidth + 1);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [source, wrapped, lineNumbers]);

  return (
    <figure className={cx(css.block, flush && css.flush, className)} aria-label={`${filename ?? language} source code`}>
      <figcaption className={css.header}>
        <span className={css.file}>
          <HugeiconsIcon icon={SourceCodeIcon} {...glyph} />
          {filename && <span className={css.name} title={filename}>{filename}</span>}
          <span className={css.language}>{language}</span>
        </span>
        <span className={css.tools}>
          {(wide || wrapped) && (
            <Button variant="ghost" size="sm" iconOnly className={css.wrap} aria-label="Wrap long lines" title="Wrap long lines"
              aria-pressed={wrapped} aria-controls={id} onClick={() => setWrapped(!wrapped)}>
              <HugeiconsIcon icon={TextWrapIcon} {...glyph} />
            </Button>
          )}
          <CopyButton variant="ghost" size="sm" fold failedLabel="Failed" value={source} onCopied={() => onCopy?.(source)} />
        </span>
      </figcaption>
      <motion.div
        className={css.view}
        data-folded={(collapsible && !open) || undefined}
        initial={false}
        animate={{ height: collapsible && !open ? maxLines * lineHeight + inset + peek : "auto" }}
        transition={calm ? { duration: 0 } : springs.settle}
      >
        <pre
          ref={pane}
          id={id}
          tabIndex={0}
          role="group"
          aria-label="Code"
          className={css.code}
          data-wrap={wrapped || undefined}
          data-numbers={lineNumbers || undefined}
          style={{ "--digits": String(startLine + lines.length - 1).length } as CSSProperties}
        >
          <code>
            {lines.map((line, index) => {
              const number = startLine + index;
              return (
                <span key={index} className={css.line} data-line={number} data-marked={marked(number) || undefined}>
                  {line.map((token, at) => token.kind ? <span key={at} className={css[token.kind]}>{token.text}</span> : token.text)}
                  {"\n"}
                </span>
              );
            })}
          </code>
        </pre>
      </motion.div>
      {collapsible && (
        <button type="button" className={css.more} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <ActionSwapFace label={open ? "Show less" : `Show all ${lines.length} lines`} />
          <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} size={14} />
        </button>
      )}
    </figure>
  );
}

export default CodeBlock;
