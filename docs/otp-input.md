# OTP input

Takes a one-time code cell by cell, or all at once from a paste or a text message.

- Name: `otp-input`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add otp-input
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/otp-input.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { OtpInput } from "@/components/uiframe/OtpInput";
```

## Props

```ts
type OtpInputProps = {
  label: string;
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Called once each time the last cell is filled. Verify the code on your server here. */
  onComplete?: (value: string) => void;
  description?: ReactNode;
  error?: string;
  /** Shown once the server has accepted the code. */
  success?: string;
  /** Digits only with a numeric keyboard, or letters and digits. */
  mode?: "numeric" | "text";
  /** Splits the cells into groups of this many, such as 3 for "123 456". */
  groupSize?: number;
  /** Keeps the code legible but blocks edits while it is checked. */
  busy?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  /** Next to the message, such as a "Send a new code" button. */
  actions?: ReactNode;
  /** Adds a hidden field with the whole code to a surrounding form. */
  name?: string;
  className?: string;
};
```

## Example

Runs as it is after `add otp-input --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { OtpInput } from "@/components/uiframe/OtpInput";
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
```
