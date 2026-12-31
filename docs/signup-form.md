# Sign up form

Creates an account with inline validation, a password strength reading and a confirmed end state.

- Name: `signup-form`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 19, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add signup-form
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/signup-form.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SignupForm } from "@/components/uiframe/SignupForm";
```

## Props

```ts
type SignupFormProps = {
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

type SignupFormValues = { name: string; email: string; password: string; updates: boolean };

type SignupFormField = "name" | "email" | "password";

type SignupFormProvider = { id: string; label: string; icon?: ReactNode };
```

## Example

Runs as it is after `add signup-form --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Building03Icon, Key01Icon } from "@hugeicons/core-free-icons";
import { SignupForm } from "@/components/uiframe/SignupForm";
import { Toast } from "@/components/uiframe/Toast";
import { glyph } from "@/components/uiframe/core";

export default function SignupFormDemo() {
  const [round, setRound] = useState(0);
  const [taken, setTaken] = useState<{ email: string }>();
  const [leaving, setLeaving] = useState(false);
  return (
    <>
      <SignupForm key={round} fieldErrors={taken}
        description="Try taken@example.com to see an answer from the server."
        providers={[
          { id: "sso", label: "Single sign-on", icon: <HugeiconsIcon icon={Building03Icon} {...glyph} /> },
          { id: "passkey", label: "Passkey", icon: <HugeiconsIcon icon={Key01Icon} {...glyph} /> }
        ]}
        onProvider={() => new Promise<void>(resolve => setTimeout(resolve, 1200))}
        onSubmit={async values => {
          setTaken(undefined);
          await new Promise(resolve => setTimeout(resolve, 1000));
          if (values.email !== "taken@example.com") return;
          setTaken({ email: "An account already uses this address." });
          throw new Error("Check your email address and try again.");
        }}
        onContinue={() => { setTaken(undefined); setRound(value => value + 1); }}
        onSignIn={() => setLeaving(true)}
        legal="This is a demo form. Nothing you type leaves this page." />
      <Toast open={leaving} onOpenChange={setLeaving} tone="info" title="Sign in opens here in your app" duration={3200} />
    </>
  );
}
```
