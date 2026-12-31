# Centered login

A sign in page that leads with a passkey and falls back to an emailed code.

- Name: `login-centered`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 18, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add login-centered
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/login-centered.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { LoginCentered } from "@/components/uiframe/LoginCentered";
```

## Props

```ts
type LoginCenteredProps = {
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

type LoginCenteredValues =
  | { method: "passkey"; mode: LoginCenteredMode }
  | { method: "code"; mode: LoginCenteredMode; email: string; code: string }
  | { method: "provider"; mode: LoginCenteredMode; provider: string };

type LoginCenteredMode = "sign-in" | "sign-up";

type LoginCenteredProvider = { id: string; label: string; icon?: ReactNode };
```

## Example

Runs as it is after `add login-centered --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Building03Icon, Key01Icon, Layers01Icon } from "@hugeicons/core-free-icons";
import { LoginCentered } from "@/components/uiframe/LoginCentered";
import { glyph } from "@/components/uiframe/core";

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export default function LoginCenteredDemo() {
  const [round, setRound] = useState(0);
  return (
    <LoginCentered key={round} product="Fieldbook"
      brand={<><HugeiconsIcon icon={Layers01Icon} {...glyph} size={20} />Fieldbook</>}
      providers={[
        { id: "sso", label: "Single sign-on", icon: <HugeiconsIcon icon={Building03Icon} {...glyph} /> },
        { id: "key", label: "Security key", icon: <HugeiconsIcon icon={Key01Icon} {...glyph} /> }
      ]}
      onRequestCode={() => wait(800)}
      onSubmit={async values => {
        await wait(values.method === "passkey" ? 1400 : 800);
        if (values.method === "code" && values.code !== "482913") throw new Error("That code did not match. In this demo it is 482913.");
      }}
      onContinue={() => setRound(value => value + 1)}
      footer="Demo code: 482913. Nothing leaves this page." />
  );
}
```
