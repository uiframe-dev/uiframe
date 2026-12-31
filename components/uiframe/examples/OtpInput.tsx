"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../Button";
import { OtpInput } from "../OtpInput";
import css from "./OtpInput.module.css";

const right = "428193";

export default function OtpInputDemo() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<"idle" | "checking" | "wrong" | "done">("idle");
  const [wait, setWait] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!wait) return;
    const tick = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(tick);
  }, [wait]);

  function verify(value: string) {
    setState("checking");
    timer.current = setTimeout(() => setState(value === right ? "done" : "wrong"), 900);
  }

  function resend() {
    if (wait) return;
    // A check that is still running belongs to the old code.
    clearTimeout(timer.current);
    setCode(""); setState("idle"); setWait(30);
  }

  return (
    <div className={css.stack}>
      <section className={css.card}>
        <h3>Confirm it is you</h3>
        <p>Enter the code we sent to mara@example.com. For this demo it is {right}.</p>
        <OtpInput label="Verification code" groupSize={3} value={code} busy={state === "checking"}
          onChange={next => { setCode(next); if (state !== "idle") setState("idle"); }} onComplete={verify}
          description={state === "checking" ? "Checking the code" : wait ? "New code sent. It works for 10 minutes" : "The code works for 10 minutes"}
          error={state === "wrong" ? "That code doesn't match. Check it and try again." : undefined}
          success={state === "done" ? "Code accepted" : undefined}
          actions={state !== "done" && (
            <Button variant="ghost" size="sm" aria-disabled={wait > 0 || undefined} onClick={resend}>
              {wait ? `Send again in ${wait}s` : "Send a new code"}
            </Button>
          )} />
      </section>
      <div className={css.pair}>
        <OtpInput label="Recovery key" length={4} mode="text" defaultValue="K7" description="Letters and digits" />
        <OtpInput label="Code, locked" length={4} defaultValue="3051" disabled description="Too many attempts. Try again in an hour." />
      </div>
    </div>
  );
}
