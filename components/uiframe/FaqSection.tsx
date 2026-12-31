/* UIFrame. MIT licence. */
"use client";

import { useId, useMemo, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { Accordion } from "./Accordion";
import { Button } from "./Button";
import { CtaSectionAction, type CtaSectionActionConfig } from "./CtaSectionAction";
import { SearchField } from "./SearchField";
import { cx, springs, useControllable, useReducedMotion } from "./core";
import css from "./FaqSection.module.css";

export type FaqSectionVariant = "accordion" | "columns" | "search";
export type FaqSectionItem = {
  /** Defaults to the question. */
  id?: string;
  question: string;
  answer: ReactNode;
  /** A small mark before the question. */
  icon?: ReactNode;
  /** Groups questions in the columns layout. */
  topic?: string;
  /** What the search looks through when `answer` is not plain text. */
  keywords?: string;
};

export type FaqSectionProps = {
  variant?: FaqSectionVariant;
  title?: ReactNode;
  description?: ReactNode;
  items: readonly FaqSectionItem[];
  /** Lets several answers stay open. */
  multiple?: boolean;
  /** Ids of the open answers. */
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (open: readonly string[]) => void;
  topic?: string;
  defaultTopic?: string;
  onTopicChange?: (topic: string) => void;
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** A way out for whoever did not find an answer. */
  contact?: { title: ReactNode; description?: ReactNode; action: CtaSectionActionConfig };
  className?: string;
};

const keyOf = (item: FaqSectionItem) => item.id ?? item.question;
const topicOf = (item: FaqSectionItem) => item.topic ?? "General";
const textOf = (item: FaqSectionItem) => item.keywords ?? (typeof item.answer === "string" ? item.answer : "");

function Marked({ text, term }: { text: string; term: string }) {
  if (!term) return text;
  const parts: ReactNode[] = [], hay = text.toLowerCase();
  let from = 0;
  // Lower-casing can change the length of rare characters; then the offsets would lie, so nothing is marked.
  if (hay.length === text.length) {
    for (let at = hay.indexOf(term); at >= 0; at = hay.indexOf(term, from)) {
      parts.push(text.slice(from, at), <mark key={at} className={css.found}>{text.slice(at, at + term.length)}</mark>);
      from = at + term.length;
    }
  }
  return <>{parts}{text.slice(from)}</>;
}

/** The part of a closed answer that matched, cut at word edges, so a result explains itself. */
function excerpt(text: string, term: string) {
  const at = text.toLowerCase().indexOf(term);
  if (at < 0) return "";
  const from = at <= 32 ? 0 : text.indexOf(" ", at - 32) + 1;
  const end = at + term.length + 48, to = end >= text.length ? text.length : Math.max(text.lastIndexOf(" ", end), at + term.length);
  return `${from > 0 ? "… " : ""}${text.slice(Math.min(from, at), to)}${to < text.length ? " …" : ""}`;
}

/** Questions people ask, answered in place: one list, grouped by topic, or searchable. */
export function FaqSection({
  variant = "accordion", title = "Frequently asked questions", description, items, multiple = false,
  value, defaultValue, onChange, topic, defaultTopic, onTopicChange, query, defaultQuery = "", onQueryChange,
  contact, className
}: FaqSectionProps) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const reduced = useReducedMotion();
  const topics = useMemo(() => [...new Set(items.map(topicOf))], [items]);
  const [open, setOpen] = useControllable<readonly string[]>(value, defaultValue ?? items.slice(0, 1).map(keyOf), onChange);
  const [chosen, setChosen] = useControllable(topic, defaultTopic ?? topics[0] ?? "", onTopicChange);
  const [search, setSearch] = useControllable(query, defaultQuery, onQueryChange);
  const term = variant === "search" ? search.trim().toLowerCase() : "";

  const shown = variant === "columns" ? items.filter(item => topicOf(item) === chosen)
    : term ? items.filter(item => `${item.question} ${textOf(item)}`.toLowerCase().includes(term)) : items;

  const heading = (
    <header className={css.head}>
      <h2 id={id}>{title}</h2>
      {description && <p>{description}</p>}
    </header>
  );
  const outlet = contact && (
    <div className={css.contact}>
      <p><strong>{contact.title}</strong>{contact.description && <span>{contact.description}</span>}</p>
      <CtaSectionAction action={contact.action} variant="secondary" size="sm" />
    </div>
  );
  const list = (
    <Accordion size="lg" multiple={multiple} value={open} onChange={setOpen}
      items={shown.map(item => {
        const hint = term && !open.includes(keyOf(item)) && !item.question.toLowerCase().includes(term) && typeof item.answer === "string"
          ? excerpt(item.answer, term) : "";
        const ask = <><Marked text={item.question} term={term} />{hint && <span className={css.excerpt}><Marked text={hint} term={term} /></span>}</>;
        const answer = typeof item.answer === "string" ? <Marked text={item.answer} term={term} /> : item.answer;
        return {
          value: keyOf(item),
          title: item.icon ? <span className={css.ask}><span className={css.sign} aria-hidden="true">{item.icon}</span><span>{ask}</span></span> : ask,
          content: item.icon ? <div className={css.inset}>{answer}</div> : answer
        };
      })} />
  );

  if (variant === "columns") {
    return (
      <section className={cx(css.root, className)} aria-labelledby={id}>
        <div className={css.columns}>
          <div className={css.rail}>
            {heading}
            <div className={css.topics} role="group" aria-label="Topics">
              {topics.map(name => (
                <button key={name} type="button" className={css.topic} aria-pressed={name === chosen} onClick={() => setChosen(name)}>
                  {name === chosen && <motion.span layoutId={`${id}-topic`} className={css.on} style={{ borderRadius: 12 }} transition={reduced ? { duration: 0 } : springs.move} />}
                  <span>{name}</span>
                  <span className={css.count}>{items.filter(item => topicOf(item) === name).length}</span>
                </button>
              ))}
            </div>
          </div>
          <div key={chosen} className={css.swap}>{list}</div>
          {outlet}
        </div>
      </section>
    );
  }

  return (
    <section className={cx(css.root, className)} aria-labelledby={id}>
      <div className={css.stack}>
        {heading}
        {variant === "search" && (
          <div className={css.search}>
            <SearchField ref={field} label="Search questions" placeholder="Search questions" value={search} onChange={setSearch} />
            <p role="status">{term ? `${shown.length} of ${items.length} questions match` : `${items.length} questions`}</p>
          </div>
        )}
        {shown.length > 0 ? list : (
          <div className={css.empty}>
            <p>No question mentions “{search.trim()}”.</p>
            <Button variant="secondary" size="sm" onClick={() => { setSearch(""); field.current?.focus(); }}>Clear search</Button>
          </div>
        )}
        {outlet}
      </div>
    </section>
  );
}

export default FaqSection;
