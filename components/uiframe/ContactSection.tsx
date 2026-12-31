/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircleIcon, CheckmarkCircle02Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { CopyButton } from "./CopyButton";
import { CtaSectionAction, type CtaSectionActionConfig } from "./CtaSectionAction";
import { Field, Textarea, TextInput } from "./Field";
import { Notice } from "./Notice";
import { useSteadyClicks } from "./steadyClicks";
import { cx, glyph, springs, useControllable, useRoving, VisuallyHidden, useReducedMotion } from "./core";
import css from "./ContactSection.module.css";

export type ContactSectionValues = { name: string; email: string; topic: string; message: string };

export type ContactSectionChannel = {
  value: string;
  label: string;
  /** Shown under the label, e.g. opening hours. */
  meta?: string;
  icon?: ReactNode;
  description?: ReactNode;
  /** An address or number to show with a copy button. */
  contact?: string;
  action?: CtaSectionActionConfig;
};

export type ContactSectionOffice = {
  city: string;
  /** IANA name, e.g. "Europe/Lisbon". */
  timeZone: string;
  address: readonly string[];
  email?: string;
  /** Opening and closing hour, 0 to 24. Defaults to 9 and 18. */
  hours?: readonly [number, number];
  /** Open days, Sunday is 0. Defaults to Monday to Friday. */
  days?: readonly number[];
};

type ContactSectionShared = {
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
};
export type ContactSectionFormProps = ContactSectionShared & {
  variant?: "form";
  /** Facts beside the form, e.g. when to expect an answer. */
  facts?: readonly { icon?: ReactNode; text: ReactNode; /** Adds a copy button for this value, e.g. your address. */ copy?: string }[];
  /** Pass an empty list to leave the topic out. */
  topics?: readonly string[];
  maxLength?: number;
  submitLabel?: string;
  /** Receives checked values; the section itself never sends anything. The confirmation appears when the
   *  promise resolves. Reject to show the failure notice and keep what was written. */
  onSubmit: (values: ContactSectionValues) => unknown;
  successTitle?: ReactNode;
  successMessage?: ReactNode;
  /** A line under the button, e.g. a link to the privacy policy. */
  footnote?: ReactNode;
};
export type ContactSectionChannelsProps = ContactSectionShared & {
  variant: "channels";
  channels: readonly ContactSectionChannel[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};
export type ContactSectionOfficesProps = ContactSectionShared & {
  variant: "offices";
  offices: readonly ContactSectionOffice[];
  locale?: string;
};
export type ContactSectionProps = ContactSectionFormProps | ContactSectionChannelsProps | ContactSectionOfficesProps;

/** A box that glides to the height of whatever it holds. */
function Glide({ children, className }: { children: ReactNode; className?: string }) {
  const inner = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = inner.current;
    if (!node) return;
    const watch = new ResizeObserver(() => setHeight(node.offsetHeight));
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return (
    <motion.div className={cx(css.glide, className)} initial={false} animate={{ height }} transition={reduced ? { duration: 0 } : springs.settle}>
      <div ref={inner}>{children}</div>
    </motion.div>
  );
}

const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const blank: ContactSectionValues = { name: "", email: "", topic: "", message: "" };
type Problems = Partial<Record<keyof ContactSectionValues, string>>;

function check(values: ContactSectionValues, needsTopic: boolean): Problems {
  const problems: Problems = {};
  if (!values.name.trim()) problems.name = "Enter your name.";
  if (!values.email.trim()) problems.email = "Enter your email address.";
  else if (!emailShape.test(values.email.trim())) problems.email = "Enter an email like name@example.com.";
  if (needsTopic && !values.topic) problems.topic = "Choose a topic.";
  if (!values.message.trim()) problems.message = "Write a short message.";
  return problems;
}

const starterTopics = ["General", "Sales", "Support", "Something else"] as const;

function ContactForm({
  topics = starterTopics, maxLength = 1000, submitLabel = "Send message", onSubmit, footnote,
  successTitle = "Message sent", successMessage
}: ContactSectionFormProps) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const first = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState(blank);
  const [touched, setTouched] = useState<Partial<Record<keyof ContactSectionValues, boolean>>>({});
  const [phase, setPhase] = useState<"idle" | "sending" | "failed" | "sent">("idle");
  const again = useRef(false);
  const sending = phase === "sending";
  const problems = check(values, topics.length > 0);
  const shown = (key: keyof ContactSectionValues) => touched[key] ? problems[key] : undefined;
  const set = (key: keyof ContactSectionValues, value: string) => setValues(old => ({ ...old, [key]: value }));
  const leave = (key: keyof ContactSectionValues) => () => { if (values[key]) setTouched(old => ({ ...old, [key]: true })); };

  // The control that had focus is gone once the faces swap, so focus moves with them.
  useLayoutEffect(() => {
    if (phase === "sent") done.current?.focus({ preventScroll: true });
    else if (again.current) { again.current = false; first.current?.focus({ preventScroll: true }); }
  }, [phase]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const wrong = Object.keys(problems)[0];
    if (wrong) {
      setTouched({ name: true, email: true, topic: true, message: true });
      form.current?.querySelector<HTMLElement>(`[name="${wrong}"]`)?.focus();
      return;
    }
    setPhase("sending");
    try {
      await onSubmit({ name: values.name.trim(), email: values.email.trim(), topic: values.topic, message: values.message.trim() });
      setPhase("sent");
    } catch {
      setPhase("failed");
    }
  }

  if (phase === "sent") {
    return (
      <div className={css.sent}>
        <HugeiconsIcon icon={CheckmarkCircle02Icon} {...glyph} size={28} />
        <h3 ref={done} tabIndex={-1}>{successTitle}</h3>
        <p>{successMessage ?? <>We'll reply to <strong>{values.email.trim()}</strong>.</>}</p>
        <Button variant="secondary" onClick={() => { again.current = true; setValues(blank); setTouched({}); setPhase("idle"); }}>Send another message</Button>
      </div>
    );
  }

  return (
    // post: a submit before the scripts arrive must not put what was written into the address bar.
    <form ref={form} method="post" className={css.form} onSubmit={submit} noValidate>
      <div className={css.pair}>
        <Field label="Name" htmlFor={`${id}-name`} required error={shown("name")}>
          <TextInput ref={first} name="name" autoComplete="name" value={values.name} readOnly={sending}
            onChange={event => set("name", event.target.value)} onBlur={leave("name")} />
        </Field>
        <Field label="Email" htmlFor={`${id}-email`} required error={shown("email")}>
          <TextInput name="email" type="email" inputMode="email" autoComplete="email" value={values.email} readOnly={sending}
            onChange={event => set("email", event.target.value)} onBlur={leave("email")} />
        </Field>
      </div>
      {topics.length > 0 && (
        <fieldset className={css.topics} role="radiogroup" aria-required="true" aria-invalid={shown("topic") ? true : undefined} aria-describedby={shown("topic") ? `${id}-topic` : undefined}>
          <legend>Topic</legend>
          <div>
            {topics.map(topic => (
              <label key={topic}>
                <input type="radio" name="topic" value={topic} checked={values.topic === topic} disabled={sending} onChange={() => set("topic", topic)} />
                <span>{topic}</span>
              </label>
            ))}
          </div>
          {shown("topic") && <p id={`${id}-topic`}><HugeiconsIcon icon={AlertCircleIcon} {...glyph} size={14} />{problems.topic}</p>}
        </fieldset>
      )}
      <Field label="Message" htmlFor={`${id}-message`} required error={shown("message")} maxLength={maxLength}>
        <Textarea name="message" rows={5} maxLength={maxLength} value={values.message} readOnly={sending}
          onChange={event => set("message", event.target.value)} onBlur={leave("message")} />
      </Field>
      {phase === "failed" && <Notice tone="danger" role="alert" title="Your message wasn't sent">Nothing was lost. Try sending it again.</Notice>}
      <div className={css.submit}>
        <Button type="submit" loading={sending}>{submitLabel}</Button>
        {footnote && <p>{footnote}</p>}
      </div>
      <VisuallyHidden role="status">{sending ? "Sending your message" : ""}</VisuallyHidden>
    </form>
  );
}

function Channels({ channels, value, defaultValue, onChange }: ContactSectionChannelsProps) {
  const id = useId();
  const reduced = useReducedMotion();
  const [picked, setPicked] = useControllable(value, defaultValue ?? channels[0]?.value ?? "", onChange);
  const move = useRoving({ selector: "[role='tab']", orientation: "both" });
  const active = channels.find(channel => channel.value === picked) ?? channels[0];
  if (!active) return null;
  const choose = (next: string) => { if (next !== active.value) setPicked(next); };
  return (
    <div className={css.channels}>
      <div role="tablist" aria-label="Ways to reach us" aria-orientation="vertical" className={css.tabs} onKeyDown={move}>
        {channels.map(channel => {
          const on = channel === active;
          return (
            <button key={channel.value} type="button" role="tab" id={`${id}-${channel.value}`} aria-selected={on} aria-controls={`${id}-panel`}
              tabIndex={on ? 0 : -1} className={css.tab} onClick={() => choose(channel.value)} onFocus={() => choose(channel.value)}>
              {on && <motion.span layoutId={`${id}-on`} className={css.on} style={{ borderRadius: 14 }} transition={reduced ? { duration: 0 } : springs.move} />}
              {channel.icon && <span className={css.icon} aria-hidden="true">{channel.icon}</span>}
              <span className={css.tabText}><span>{channel.label}</span>{channel.meta && <span>{channel.meta}</span>}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${active.value}`} className={css.card}>
        <Glide>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={active.value} className={css.channel} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .12 }}>
              <h3>{active.label}</h3>
              {active.description && <p>{active.description}</p>}
              {active.contact && <div className={css.copy}><span>{active.contact}</span><CopyButton value={active.contact} variant="ghost" size="sm" /></div>}
              {active.action && <CtaSectionAction action={active.action} />}
            </motion.div>
          </AnimatePresence>
        </Glide>
      </div>
    </div>
  );
}

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Offices({ offices, locale = "en-US" }: ContactSectionOfficesProps) {
  // The clock starts in the browser, so server and client never disagree about the time.
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 10_000);
    return () => window.clearInterval(timer);
  }, []);

  const hourName = (hour: number) => new Intl.DateTimeFormat(locale, { hour: "numeric", timeZone: "UTC" }).format(Date.UTC(2024, 0, 1, hour % 24));
  return (
    <ul className={css.offices}>
      {offices.map(({ city, timeZone, address, email, hours: [from, until] = [9, 18], days = [1, 2, 3, 4, 5] }) => {
        let time = "", open = false;
        if (now) {
          time = new Intl.DateTimeFormat(locale, { timeZone, hour: "numeric", minute: "2-digit" }).format(now);
          const parts = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(now);
          const part = (type: string) => parts.find(entry => entry.type === type)?.value ?? "";
          const hour = Number(part("hour"));
          open = days.includes(weekdays.indexOf(part("weekday"))) && hour >= from && hour < until;
        }
        return (
          <li key={city} className={css.card}>
            <div className={css.officeHead}>
              <h3>{city}</h3>
              <span className={css.time}><HugeiconsIcon icon={Clock01Icon} {...glyph} size={14} /><VisuallyHidden>Local time </VisuallyHidden>{time || "--:--"}</span>
            </div>
            <Badge tone={open ? "green" : "neutral"} dot={open}>{!now ? "Checking hours" : open ? `Open until ${hourName(until)}` : "Closed now"}</Badge>
            <address>{address.map(line => <span key={line}>{line}</span>)}</address>
            {email && <a href={`mailto:${email}`}>{email}</a>}
          </li>
        );
      })}
    </ul>
  );
}

/** A way to get in touch: a checked form, a set of support channels, or offices with their local time. */
export function ContactSection(props: ContactSectionProps) {
  const id = useId();
  const root = useRef<HTMLElement>(null);
  useSteadyClicks(root);
  const { title = "Get in touch", description, className } = props;
  const isForm = props.variant === undefined || props.variant === "form";
  return (
    <section ref={root} className={cx(css.root, className)} aria-labelledby={id}>
      <div className={css.inner} data-form={isForm || undefined}>
        <header className={css.head}>
          <h2 id={id}>{title}</h2>
          {description && <p>{description}</p>}
          {isForm && !!props.facts?.length && (
            <ul>{props.facts.map((fact, index) => <li key={index}>{fact.icon && <span aria-hidden="true">{fact.icon}</span>}<span className={css.fact}>{fact.text}</span>{fact.copy && <CopyButton value={fact.copy} label="Copy address" iconOnly variant="ghost" size="sm" className={css.factCopy} />}</li>)}</ul>
          )}
        </header>
        {props.variant === "channels" ? <Channels {...props} />
          : props.variant === "offices" ? <Offices {...props} />
          : <div className={css.card}><Glide><ContactForm {...props} /></Glide></div>}
      </div>
    </section>
  );
}

export default ContactSection;
