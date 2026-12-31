/* UIFrame. MIT licence. */
"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { FingerPrintIcon, Mail01Icon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { CountdownDigits } from "./CountdownDigits";
import { Field, TextInput } from "./Field";
import { LoginCenteredFacts, LoginCenteredSteps, LoginCenteredTick } from "./LoginCenteredSteps";
import { Notice } from "./Notice";
import { OtpInput } from "./OtpInput";
import { useSteadyClicks } from "./steadyClicks";
import { cx, glyph, useControllable, VisuallyHidden, useReducedMotion } from "./core";
import css from "./LoginCentered.module.css";

export type LoginCenteredMode = "sign-in" | "sign-up";
export type LoginCenteredProvider = { id: string; label: string; icon?: ReactNode };
export type LoginCenteredValues =
  | { method: "passkey"; mode: LoginCenteredMode }
  | { method: "code"; mode: LoginCenteredMode; email: string; code: string }
  | { method: "provider"; mode: LoginCenteredMode; provider: string };
export type LoginCenteredProps = {
  /** Finishes signing in. Resolve once the server confirmed it; reject with an Error to show its message. */
  onSubmit?: (values: LoginCenteredValues) => void | Promise<void>;
  /** Sends the code. Resolve once it is on its way; reject with an Error to show its message. */
  onRequestCode?: (values: { email: string; mode: LoginCenteredMode }) => void | Promise<void>;
  /** Called from the button on the last step. Without it the step has no button. */
  onContinue?: () => void;
  /** Offers a passkey first. Turn it off to start with the email field. */
  passkey?: boolean;
  /** Other ways in, up to three. */
  providers?: readonly LoginCenteredProvider[];
  mode?: LoginCenteredMode;
  defaultMode?: LoginCenteredMode;
  onModeChange?: (mode: LoginCenteredMode) => void;
  /** Mark and name in the top bar. */
  brand?: ReactNode;
  /** Name used in the headings. */
  product?: string;
  /** Terms and privacy links. */
  footer?: ReactNode;
  codeLength?: number;
  /** Seconds before another code can be asked for. */
  resendAfter?: number;
  /** Fills the viewport, for when the block is the page. */
  fullScreen?: boolean;
  className?: string;
};

type Step = "start" | "email" | "code" | "done";
const reason = (error: unknown, fallback: string) => error instanceof Error && error.message ? error.message : fallback;
const emailFault = (email: string) => !email.trim() ? "Enter your email address."
  : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? "" : "Enter a full address, like name@example.com.";

const rings = Array.from({ length: 11 }, (_, index) => ({ radius: 230 + index * 46 + index * index * 3.5, depth: 2 + index * 2.6 }));
const drift = { stiffness: 60, damping: 20, mass: .9 };

function Ring({ radius, depth, x, y }: { radius: number; depth: number; x: MotionValue<number>; y: MotionValue<number> }) {
  const cx = useTransform(x, value => value * depth), cy = useTransform(y, value => value * depth);
  return <motion.circle r={radius} cx={cx} cy={cy} />;
}

/** Rings around the card. They lean toward the pointer, the outer ones further, and send out a pulse while a device is asked. */
function Rings({ x, y, asking }: { x: MotionValue<number>; y: MotionValue<number>; asking: boolean }) {
  const calm = useReducedMotion();
  const easedX = useSpring(x, drift), easedY = useSpring(y, drift);
  return (
    <svg className={css.rings} aria-hidden="true">
      <svg x="50%" y="50%" overflow="visible">
        {rings.map(ring => <Ring key={ring.radius} {...ring} x={easedX} y={easedY} />)}
        <AnimatePresence>
          {asking && (calm ? [0] : [0, 1, 2]).map(turn => (
            <motion.circle key={turn} className={css.pulse}
              initial={calm ? { r: 236, opacity: 0 } : { r: 170, opacity: 0 }}
              animate={calm ? { opacity: .7 } : { r: [170, 400], opacity: [0, .7, 0] }}
              exit={{ opacity: 0, transition: { duration: calm ? 0 : .2 } }}
              transition={calm ? { duration: 0 } : { duration: 2.4, delay: turn * .8, repeat: Infinity, ease: [.22, .6, .36, 1] }} />
          ))}
        </AnimatePresence>
      </svg>
    </svg>
  );
}

export function LoginCentered({
  onSubmit, onRequestCode, onContinue, passkey = true, providers = [], mode, defaultMode = "sign-in", onModeChange,
  brand, product, footer, codeLength = 6, resendAfter = 30, fullScreen = false, className
}: LoginCenteredProps) {
  const uid = useId();
  const [intent, setIntent] = useControllable<LoginCenteredMode>(mode, defaultMode, onModeChange);
  const joining = intent === "sign-up";
  const opening: Step = passkey && !joining ? "start" : "email";
  const [step, setStep] = useState<Step>(opening);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [checked, setChecked] = useState(false);
  const [codeFault, setCodeFault] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [fault, setFault] = useState("");
  const [status, setStatus] = useState("");
  const [wait, setWait] = useState(0);
  const root = useRef<HTMLElement>(null);
  useSteadyClicks(root);
  const attempt = useRef(0);
  const calm = useReducedMotion();
  const x = useMotionValue(0), y = useMotionValue(0);
  const [used, setUsed] = useState("");
  const moved = useRef(false);

  useEffect(() => () => { attempt.current += 1; }, []);
  useEffect(() => {
    if (step !== "code" || wait <= 0) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [step, wait]);
  // Focus follows the flow, but is never taken when the page first loads.
  useEffect(() => {
    if (!moved.current) return;
    root.current?.querySelector<HTMLElement>(`[data-step="${step}"] :is([data-login-focus], [autocomplete="one-time-code"])`)?.focus({ preventScroll: true });
  }, [step, intent]);

  // From -1 to 1 across the block. Touch has no resting pointer, so the rings stay put there.
  function lean(event: PointerEvent<HTMLElement>) {
    if (calm || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - box.left) / box.width * 2 - 1);
    y.set((event.clientY - box.top) / box.height * 2 - 1);
  }
  const settle = () => { x.set(0); y.set(0); };

  function go(next: Step, way: 1 | -1) {
    attempt.current += 1;
    moved.current = true;
    setBusy(null); setFault(""); setCodeFault(""); setChecked(false);
    setDirection(way); setStep(next);
  }

  /** Runs one request at a time. A result that arrives after the person moved on is dropped. */
  async function request(name: string, work: () => void | Promise<void>, done: () => void, failed: (error: unknown) => void) {
    if (busy) return;
    const own = ++attempt.current;
    setFault(""); setBusy(name);
    try {
      await work();
      if (own !== attempt.current) return;
      setBusy(null);
      done();
    } catch (error) {
      if (own !== attempt.current) return;
      setBusy(null);
      failed(error);
    }
  }
  function finish(values: LoginCenteredValues, name: string) {
    void request(name, () => onSubmit?.(values), () => {
      setUsed(values.method === "passkey" ? "Passkey" : values.method === "code" ? "Email code"
        : providers.find(provider => provider.id === values.provider)?.label ?? "Another account");
      go("done", 1);
      setStatus(joining ? "Account created" : "Signed in");
    }, error => {
      if (values.method === "code") {
        setCode("");
        setCodeFault(reason(error, "That code did not work. Check the latest email and try again."));
        root.current?.querySelector<HTMLElement>("[data-step='code'] input")?.focus();
      } else setFault(reason(error, "Signing in did not finish. Try again or use another method."));
    });
  }
  function sendCode(again: boolean) {
    void request(again ? "resend" : "email", () => onRequestCode?.({ email: email.trim(), mode: intent }), () => {
      setCode(""); setWait(resendAfter);
      if (!again) go("code", 1); else setCodeFault("");
      setStatus(`Code sent to ${email.trim()}`);
    }, error => setFault(reason(error, "The code could not be sent. Try again.")));
  }

  function submitEmail(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setChecked(true);
    if (emailFault(email)) { document.getElementById(`${uid}-email`)?.focus(); return; }
    sendCode(false);
  }
  function verify(value: string) {
    if (value.length < codeLength) { setCodeFault(`Enter all ${codeLength} digits.`); return; }
    finish({ method: "code", mode: intent, email: email.trim(), code: value }, "code");
  }
  function switchMode() {
    const next = joining ? "sign-in" : "sign-up";
    setIntent(next);
    go(next === "sign-in" && passkey ? "start" : "email", joining ? -1 : 1);
    setStatus(next === "sign-up" ? "Create an account" : "Sign in");
  }

  const others = providers.length > 0 && (
    <>
      <div className={css.divider}>or</div>
      <div className={css.providers} role="group" aria-label="Other ways to continue">
        {providers.map(provider => (
          <Button key={provider.id} variant="secondary" loading={busy === provider.id}
            aria-disabled={(!!busy && busy !== provider.id) || undefined}
            onClick={() => finish({ method: "provider", mode: intent, provider: provider.id }, provider.id)}>
            {provider.icon}{provider.label}
          </Button>
        ))}
      </div>
    </>
  );
  const problem = (
    <AnimatePresence initial={false}>
      {fault && <Notice key="fault" tone="danger" title={fault} className={css.fault} />}
    </AnimatePresence>
  );

  return (
    <section ref={root} className={cx(css.root, fullScreen && css.full, className)} onPointerMove={lean} onPointerLeave={settle} aria-label={joining ? "Create an account" : "Sign in"}>
      <Rings x={x} y={y} asking={busy === "passkey"} />

      <header className={css.bar}>
        <div className={css.brand}>{brand}</div>
        {step !== "done" && (
          <p className={css.switch}>
            <span>{joining ? "Have an account?" : "New here?"}</span>
            {/* A new button for each mode, so the second half of a double click cannot switch straight back. */}
            <Button key={intent} variant="ghost" size="sm" onClick={switchMode}>{joining ? "Sign in" : "Create account"}</Button>
          </p>
        )}
      </header>

      <div className={css.stage}>
        <LoginCenteredSteps step={step === "email" ? `email-${intent}` : step} direction={direction}>
          <div data-step={step} className={css.step}>
            {step === "start" && (
              <>
                <h2 className={css.title}>{product ? `Sign in to ${product}` : "Sign in"}</h2>
                <p className={css.lead}>Use a passkey, or get a code by email.</p>
                {problem}
                <div className={css.stack}>
                  <Button data-login-focus="" loading={busy === "passkey"} aria-disabled={(!!busy && busy !== "passkey") || undefined}
                    onClick={() => finish({ method: "passkey", mode: intent }, "passkey")}>
                    <HugeiconsIcon icon={FingerPrintIcon} {...glyph} />Sign in with a passkey
                  </Button>
                  {/* Stays usable while the device asks, so nobody is stuck behind a system prompt. */}
                  <Button variant="secondary" onClick={() => go("email", 1)}>
                    <HugeiconsIcon icon={Mail01Icon} {...glyph} />Continue with email
                  </Button>
                </div>
                {others}
              </>
            )}

            {step === "email" && (
              <>
                <h2 className={css.title}>{joining ? "Create your account" : "Sign in with email"}</h2>
                <p className={css.lead}>We will email you a {codeLength}-digit code.</p>
                {problem}
                <form method="post" className={css.form} noValidate onSubmit={submitEmail}>
                  <Field label={joining ? "Work email" : "Email"} htmlFor={`${uid}-email`} required
                    error={checked && emailFault(email)}>
                    <TextInput data-login-focus="" type="email" name="email" inputMode="email" autoCapitalize="none" spellCheck={false}
                      autoComplete={joining ? "email" : "username"} placeholder="name@example.com" value={email}
                      readOnly={busy === "email"} onChange={event => setEmail(event.target.value)} />
                  </Field>
                  <Button type="submit" loading={busy === "email"}>{joining ? "Create account" : "Send code"}</Button>
                </form>
                {!joining && passkey && (
                  <Button variant="ghost" size="sm" className={css.alternative} onClick={() => go("start", -1)}>
                    <HugeiconsIcon icon={FingerPrintIcon} {...glyph} />Use a passkey instead
                  </Button>
                )}
                {(joining || !passkey) && others}
              </>
            )}

            {step === "code" && (
              <>
                <h2 className={css.title}>Check your email</h2>
                <p className={css.lead}>Enter the code sent to <strong>{email.trim()}</strong></p>
                {problem}
                <form method="post" className={css.form} noValidate onSubmit={event => { event.preventDefault(); verify(code); }}>
                  <OtpInput label="Verification code" length={codeLength} value={code} error={codeFault || undefined}
                    busy={busy === "code"} onChange={next => { setCode(next); if (codeFault) setCodeFault(""); }}
                    onComplete={verify} />
                  <Button type="submit" loading={busy === "code"}>{joining ? "Verify and create account" : "Verify and sign in"}</Button>
                </form>
                <div className={css.links}>
                  <Button variant="ghost" size="sm" onClick={() => go("email", -1)}>Change email</Button>
                  <Button variant="ghost" size="sm" disabled={wait > 0} loading={busy === "resend"} onClick={() => sendCode(true)}>
                    <span className={css.wait}>{wait > 0 ? <>Resend in <VisuallyHidden>{wait} seconds</VisuallyHidden><CountdownDigits value={String(wait)} /><span aria-hidden="true">s</span></> : "Resend code"}</span>
                  </Button>
                </div>
              </>
            )}

            {step === "done" && (
              <>
                <LoginCenteredTick />
                <h2 className={css.title} tabIndex={-1} data-login-focus="">{joining ? "Your account is ready" : "You are signed in"}</h2>
                <p className={css.lead}>{product ? `${product} is ready when you are.` : "You can continue now."}</p>
                <LoginCenteredFacts items={[
                  ["Signed in with", used], ...(used === "Email code" ? [["Email", email.trim()] as const] : [])
                ]} />
                {onContinue && <Button className={css.last} onClick={onContinue}>Continue</Button>}
              </>
            )}
          </div>
        </LoginCenteredSteps>
      </div>

      <footer className={css.foot}>{footer}</footer>
      <VisuallyHidden role="status">{status}</VisuallyHidden>
    </section>
  );
}

export default LoginCentered;
