/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence } from "motion/react";
import { Button } from "./Button";
import { Checkbox } from "./Checkbox";
import { Field, TextInput } from "./Field";
import { LoginCenteredFacts, LoginCenteredSteps, LoginCenteredTick } from "./LoginCenteredSteps";
import { Notice } from "./Notice";
import { PasswordField } from "./PasswordField";
import { passwordStrengthScore } from "./PasswordStrength";
import { cx, VisuallyHidden } from "./core";
import css from "./SignupForm.module.css";

export type SignupFormValues = { name: string; email: string; password: string; updates: boolean };
export type SignupFormField = "name" | "email" | "password";
export type SignupFormProvider = { id: string; label: string; icon?: ReactNode };
export type SignupFormProps = {
  /** Creates the account. Resolve once the server confirmed it; reject with an Error to show its message. */
  onSubmit?: (values: SignupFormValues) => void | Promise<void>;
  /** Faults the server found in single fields, for example an address already in use. Cleared per field on edit. */
  fieldErrors?: Partial<Record<SignupFormField, string>>;
  /** Other ways to sign up, up to three. */
  providers?: readonly SignupFormProvider[];
  /** Starts signing up with a provider. Return a promise to keep its button loading: resolve once the account exists,
   *  or reject with an Error to show its message. Return nothing when the page is about to leave for the provider. */
  onProvider?: (id: string) => void | Promise<void>;
  /** Adds a "sign in" way out under the form. */
  onSignIn?: () => void;
  /** Called from the button on the confirmation. Without it there is no button. */
  onContinue?: () => void;
  heading?: string;
  description?: ReactNode;
  /** Label of the optional marketing choice, which always starts off. Pass null to leave it out. */
  updatesLabel?: ReactNode;
  /** Terms and privacy sentence under the button. */
  legal?: ReactNode;
  minPassword?: number;
  className?: string;
};

const order: SignupFormField[] = ["name", "email", "password"];
export function SignupForm({
  onSubmit, fieldErrors, providers = [], onProvider, onSignIn, onContinue, heading = "Create your account", description,
  updatesLabel = "Email me product updates", legal, minPassword = 8, className
}: SignupFormProps) {
  const uid = useId();
  const root = useRef<HTMLElement>(null);
  const alive = useRef(true);
  const [values, setValues] = useState<SignupFormValues>({ name: "", email: "", password: "", updates: false });
  const [checked, setChecked] = useState(false);
  const [visited, setVisited] = useState<Partial<Record<SignupFormField, boolean>>>({});
  const [edited, setEdited] = useState<Partial<Record<SignupFormField, boolean>>>({});
  const [saving, setSaving] = useState(false);
  const [opening, setOpening] = useState<SignupFormProvider | null>(null);
  const [used, setUsed] = useState("");
  const [fault, setFault] = useState("");
  const [refused, setRefused] = useState("");
  const locked = saving || !!opening;
  const [done, setDone] = useState(false);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (done) root.current?.querySelector<HTMLElement>("[data-done]")?.focus({ preventScroll: true }); }, [done]);
  const reported = JSON.stringify(fieldErrors ?? {});
  // New server faults replace what was typed since, and the first one takes focus.
  useEffect(() => {
    setEdited({});
    const first = order.find(field => fieldErrors?.[field]);
    if (first) document.getElementById(`${uid}-${first}`)?.focus();
  }, [reported, uid]);

  const local: Record<SignupFormField, string> = {
    name: values.name.trim() ? "" : "Enter your name.",
    email: !values.email.trim() ? "Enter your email address."
      : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim()) ? "" : "Enter a full address, like name@example.com.",
    password: values.password.length >= minPassword ? "" : `Use at least ${minPassword} characters.`
  };
  const errorOf = (field: SignupFormField) => ((checked || visited[field]) && local[field]) || (!edited[field] && fieldErrors?.[field]) || "";
  const strength = passwordStrengthScore(values.password, { minLength: minPassword });
  const advice = !strength.label ? `${minPassword} characters or more`
    : strength.warning ?? (strength.label === "Too short" ? `Too short, use ${minPassword} characters or more` : `${strength.label} password`);
  // A field is checked once it is left with something in it, so nobody is told off for a form they have just opened.
  const leave = (field: SignupFormField) => () => { if (values[field]) setVisited(old => ({ ...old, [field]: true })); };

  function edit(field: SignupFormField, value: string) {
    setValues(old => ({ ...old, [field]: value }));
    setEdited(old => ({ ...old, [field]: true }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked) return;
    setChecked(true);
    setFault(""); setRefused("");
    const first = order.find(field => local[field]);
    if (first) { document.getElementById(`${uid}-${first}`)?.focus(); return; }
    setSaving(true);
    try {
      await onSubmit?.({ ...values, name: values.name.trim(), email: values.email.trim() });
      if (!alive.current) return;
      setDone(true);
      // The password has done its job; it does not stay in memory behind the confirmation.
      setValues(old => ({ ...old, password: "" }));
    } catch (error) {
      if (!alive.current) return;
      setEdited({});
      setFault(error instanceof Error && error.message ? error.message : "Your account could not be created. Try again.");
    } finally {
      if (alive.current) setSaving(false);
    }
  }

  async function continueWith(provider: SignupFormProvider) {
    if (locked) return;
    setFault(""); setRefused("");
    try {
      const work = onProvider?.(provider.id);
      if (!(work instanceof Promise)) return;
      setOpening(provider);
      await work;
      if (!alive.current) return;
      setUsed(provider.label);
      setDone(true);
      setValues(old => ({ ...old, password: "" }));
    } catch (error) {
      if (alive.current) setRefused(error instanceof Error && error.message ? error.message : `${provider.label} did not finish. Try again or use your email.`);
    } finally {
      if (alive.current) setOpening(null);
    }
  }

  return (
    <section ref={root} className={cx(css.root, className)} aria-label={heading}>
      <LoginCenteredSteps step={done ? "done" : "form"}>
        {done ? (
          <div className={css.body}>
            <LoginCenteredTick />
            <h2 className={css.title} tabIndex={-1} data-done="">Your account is ready</h2>
            <p className={css.lead}>Here is what we saved. You can change it later in settings.</p>
            <LoginCenteredFacts items={[
              ...(used ? [["Signed up with", used] as const] : [["Name", values.name.trim()] as const, ["Email", values.email.trim()] as const]),
              ...(updatesLabel === null ? [] : [["Product updates", values.updates ? "On" : "Off"] as const])
            ]} />
            {onContinue && <Button className={css.wide} onClick={onContinue}>Continue</Button>}
          </div>
        ) : (
          <div className={css.body}>
            <h2 className={css.title}>{heading}</h2>
            {description && <p className={css.lead}>{description}</p>}
            {providers.length > 0 && (
              <>
                <div className={css.providers} role="group" aria-label="Sign up with">
                  {providers.map(provider => (
                    <Button key={provider.id} variant="secondary" loading={opening?.id === provider.id}
                      aria-disabled={(locked && opening?.id !== provider.id) || undefined} onClick={() => continueWith(provider)}>
                      {provider.icon}{provider.label}
                    </Button>
                  ))}
                </div>
                <AnimatePresence initial={false}>
                  {refused && <Notice key="refused" tone="danger" title={refused} className={css.refused} />}
                </AnimatePresence>
                <div className={css.divider}>or</div>
              </>
            )}
            <form className={css.form} noValidate aria-busy={saving || undefined} onSubmit={submit}>
              <Field label="Full name" htmlFor={`${uid}-name`} required error={errorOf("name")}>
                <TextInput name="name" autoComplete="name" value={values.name} readOnly={locked}
                  onBlur={leave("name")} onChange={event => edit("name", event.target.value)} />
              </Field>
              <Field label="Work email" htmlFor={`${uid}-email`} required error={errorOf("email")}>
                <TextInput type="email" name="email" inputMode="email" autoComplete="email" autoCapitalize="none"
                  spellCheck={false} placeholder="name@example.com" value={values.email} readOnly={locked}
                  onBlur={leave("email")} onChange={event => edit("email", event.target.value)} />
              </Field>
              <div className={css.password}>
                <PasswordField id={`${uid}-password`} label="Password" name="password" autoComplete="new-password" required
                  value={values.password} readOnly={locked} error={errorOf("password")}
                  hint={advice}
                  onChange={value => edit("password", value)} />
                <span className={css.meter} data-level={strength.level} aria-hidden="true"><i /><i /><i /><i /></span>
              </div>
              {updatesLabel !== null && (
                <Checkbox label={updatesLabel} name="updates" checked={values.updates} disabled={locked}
                  onChange={updates => setValues(old => ({ ...old, updates }))} />
              )}
              <div>
                <AnimatePresence initial={false}>
                  {fault && <Notice key="fault" tone="danger" title={fault} className={css.fault} />}
                </AnimatePresence>
                <Button type="submit" className={css.wide} loading={saving} aria-disabled={!!opening || undefined}>Create account</Button>
              </div>
            </form>
            {legal && <p className={css.legal}>{legal}</p>}
            {onSignIn && (
              <p className={css.switch}>Have an account? <Button variant="ghost" size="sm" onClick={onSignIn}>Sign in</Button></p>
            )}
          </div>
        )}
      </LoginCenteredSteps>
      <VisuallyHidden role="status">{saving ? "Creating your account" : opening ? `Opening ${opening.label}` : done ? "Account created" : ""}</VisuallyHidden>
    </section>
  );
}

export default SignupForm;
