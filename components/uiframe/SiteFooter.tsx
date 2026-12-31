/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowUpRight01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Field, TextInput } from "./Field";
import { cx, glyph, springs, VisuallyHidden, useReducedMotion } from "./core";
import css from "./SiteFooter.module.css";

export type SiteFooterVariant = "columns" | "minimal" | "wordmark";
export type SiteFooterLink = { label: string; href: string; external?: boolean };
export type SiteFooterColumn = { title: string; links: readonly SiteFooterLink[] };
export type SiteFooterNewsletter = {
  label?: string;
  hint?: ReactNode;
  placeholder?: string;
  /** Receives a checked address. Reject to show the failure message; the address stays in the field. */
  onSubscribe: (email: string) => unknown;
  successMessage?: ReactNode;
  failureMessage?: ReactNode;
};

export type SiteFooterProps = {
  variant?: SiteFooterVariant;
  brand?: { name: string; href?: string; mark?: ReactNode };
  tagline?: ReactNode;
  columns?: readonly SiteFooterColumn[];
  /** The single row of links in the minimal layout. Defaults to the first link of each column. */
  links?: readonly SiteFooterLink[];
  legal?: readonly SiteFooterLink[];
  socials?: readonly SiteFooterLink[];
  /** Shown only when given, because it needs somewhere to send the address. */
  newsletter?: SiteFooterNewsletter;
  /** A live service status, from your own monitoring. */
  status?: { label: string; tone?: "green" | "amber" | "red"; href?: string };
  /** Year in the copyright line. Omit to leave it out. */
  year?: number;
  /** Runs on every link press; call `event.preventDefault()` to hand navigation to a router. */
  onNavigate?: (link: SiteFooterLink, event: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
};

const starterColumns: readonly SiteFooterColumn[] = [
  { title: "Product", links: [{ label: "Overview", href: "#" }, { label: "Pricing", href: "#" }, { label: "Changelog", href: "#" }] },
  { title: "Resources", links: [{ label: "Documentation", href: "#" }, { label: "Guides", href: "#" }, { label: "Support", href: "#" }] },
  { title: "Company", links: [{ label: "About", href: "#" }, { label: "Contact", href: "#" }] }
];
const starterLegal: readonly SiteFooterLink[] = [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }];
const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function Newsletter({
  label = "Get product updates", hint, placeholder = "you@example.com", onSubscribe,
  successMessage = "Thanks. You're on the list.", failureMessage = "We couldn't sign you up. Try again."
}: SiteFooterNewsletter) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [phase, setPhase] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<ReactNode>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (phase !== "idle") return;
    const address = email.trim();
    if (!emailShape.test(address)) {
      setError(address ? "Enter an email like name@example.com." : "Enter your email address.");
      input.current?.focus();
      return;
    }
    setError(null);
    setPhase("sending");
    try {
      await onSubscribe(address);
      setPhase("done");
    } catch {
      setPhase("idle");
      setError(failureMessage);
    }
  }

  const done = phase === "done";
  return (
    <form className={css.newsletter} onSubmit={submit} noValidate>
      <Field label={label} htmlFor={id} required error={error} hint={done ? successMessage : hint}>
        <span className={css.signup} data-done={done || undefined}>
          <TextInput ref={input} type="email" name="email" autoComplete="email" inputMode="email" placeholder={placeholder}
            value={email} readOnly={phase !== "idle"}
            onChange={event => { setEmail(event.target.value); setError(null); }} />
          <Button type="submit" size="sm" variant={done ? "secondary" : "primary"} loading={phase === "sending"} aria-disabled={done || undefined}>
            {done ? <><HugeiconsIcon icon={Tick02Icon} {...glyph} />Subscribed</> : "Subscribe"}
          </Button>
        </span>
      </Field>
    </form>
  );
}

/** The name, each letter rising into place once it is scrolled to. */
function Wordmark({ name }: { name: string }) {
  const calm = useReducedMotion();
  return (
    <motion.div className={css.wordmark} aria-hidden="true" initial="low" whileInView="up" viewport={{ once: true, amount: .4 }}
      style={{ fontSize: `min(${Math.round(200 / Math.max(name.length, 1))}cqi, 32cqi)` }}>
      {Array.from(name).map((letter, index) => (
        <motion.span key={index} variants={{ low: { y: calm ? "0%" : "70%" }, up: { y: "0%" } }}
          transition={calm ? { duration: 0 } : { ...springs.settle, delay: index * .025 }}>{letter}</motion.span>
      ))}
    </motion.div>
  );
}

/** The end of every page: where to go next, who runs the site and the legal links. */
export function SiteFooter({
  variant = "columns", brand = { name: "Your company", href: "/" }, tagline, columns = starterColumns, links,
  legal = starterLegal, socials = [], newsletter, status, year, onNavigate, className
}: SiteFooterProps) {
  const id = useId();
  const anchor = (link: SiteFooterLink, content: ReactNode = link.label, style = css.link) => (
    <a className={style} href={link.href} onClick={event => onNavigate?.(link, event)}
      {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : null)}>
      {content}
      {link.external && <>
        <HugeiconsIcon icon={ArrowUpRight01Icon} {...glyph} size={14} className={css.out} />
        <VisuallyHidden> (opens in a new tab)</VisuallyHidden>
      </>}
    </a>
  );
  const row = (items: readonly SiteFooterLink[], label: string) => items.length > 0 && (
    <ul className={css.row} aria-label={label}>{items.map(link => <li key={link.label}>{anchor(link)}</li>)}</ul>
  );
  const name = <>{brand.mark && <span className={css.mark} aria-hidden="true">{brand.mark}</span>}{brand.name}</>;
  const home = brand.href ? anchor({ label: brand.name, href: brand.href }, name, css.brand) : <span className={css.brand}>{name}</span>;
  const copyright = <span className={css.copyright}>© {year !== undefined && `${year} `}{brand.name}</span>;
  const badge = status && <Badge tone={status.tone ?? "green"} dot>{status.label}</Badge>;
  const health = status && (status.href
    ? anchor({ label: status.label, href: status.href }, badge, css.status)
    : badge);

  if (variant === "minimal") {
    const single = links ?? columns.flatMap(column => column.links.slice(0, 1));
    return (
      <footer className={cx(css.root, css.minimal, className)}>
        <div className={css.bar}>
          {home}
          <nav aria-label="Footer">{row(single, "Pages")}</nav>
        </div>
        <div className={cx(css.bar, css.base)}>
          <div className={css.group}>{copyright}{row(legal, "Legal")}</div>
          <div className={css.group}>{health}{row(socials, "Social")}</div>
        </div>
      </footer>
    );
  }

  return (
    <footer className={cx(css.root, className)}>
      <div className={css.top}>
        <div className={css.intro}>
          {home}
          {tagline && <p className={css.tagline}>{tagline}</p>}
          {newsletter && <Newsletter {...newsletter} />}
        </div>
        <nav className={css.columns} aria-label="Footer">
          {columns.map((column, index) => (
            <div key={column.title}>
              <h2 id={`${id}-${index}`}>{column.title}</h2>
              <ul aria-labelledby={`${id}-${index}`}>{column.links.map(link => <li key={link.label}>{anchor(link)}</li>)}</ul>
            </div>
          ))}
        </nav>
      </div>
      <div className={cx(css.bar, css.base)}>
        <div className={css.group}>{copyright}{row(legal, "Legal")}</div>
        <div className={css.group}>{health}{row(socials, "Social")}</div>
      </div>
      {variant === "wordmark" && (
        <Wordmark name={brand.name} />
      )}
    </footer>
  );
}

export default SiteFooter;
