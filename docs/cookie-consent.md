# Cookie consent

Asks for optional cookie categories and keeps the choice easy to change.

- Name: `cookie-consent`
- Tier: free, MIT licence
- Category: Feedback, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add cookie-consent
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/cookie-consent.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { CookieConsent } from "@/components/uiframe/CookieConsent";
```

## Props

```ts
type CookieConsentProps = {
  categories?: readonly CookieConsentCategory[];
  /** The saved choice. Null means nobody has decided yet. The host stores it and loads optional scripts from it. */
  value?: CookieConsentValue | null;
  defaultValue?: CookieConsentValue | null;
  onChange?: (value: CookieConsentValue | null, action: CookieConsentAction) => void;
  onAccept?: () => void;
  onReject?: () => void;
  onSave?: (value: CookieConsentValue) => void;
  /** Remembers the choice in this browser under this key. Read it at startup with `readCookieConsent`. Ignored when `value` is given. */
  rememberAs?: string;
  /** Change it when the categories or the policy change: a choice saved for another version is asked again. */
  version?: string;
  preferencesOpen?: boolean;
  defaultPreferencesOpen?: boolean;
  onPreferencesOpenChange?: (open: boolean) => void;
  policy?: { label: string; href: string };
  position?: "bottom" | "bottom-left" | "bottom-right";
  /** Keeps a small button after a choice, so it can be changed as easily as it was made. */
  reopenable?: boolean;
  /** Fills the nearest positioned ancestor instead of the window. */
  contained?: boolean;
  labels?: Partial<CookieConsentLabels>;
  className?: string;
  ref?: Ref<CookieConsentHandle>;
};

type CookieConsentCategory = {
  id: string;
  label: string;
  description?: string;
  /** Always on, shown without a switch. */
  required?: boolean;
  /** Starting position of the switch. Leave it off unless the law that applies to you allows otherwise. */
  defaultOn?: boolean;
};

type CookieConsentValue = Record<string, boolean>;

type CookieConsentAction = "accept" | "reject" | "save" | "reset";

type CookieConsentLabels = {
  message: ReactNode; customize: string; accept: string; reject: string; save: string;
  title: string; description: ReactNode; always: string; reopen: string; close: string;
};

type CookieConsentHandle = { openPreferences: () => void; closePreferences: () => void; reset: () => void };
```

## Example

Runs as it is after `add cookie-consent --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { CookieConsent, type CookieConsentValue } from "@/components/uiframe/CookieConsent";
import css from "./CookieConsent.module.css";

export default function CookieConsentDemo() {
  const [value, setValue] = useState<CookieConsentValue | null>(null);
  const on = value ? Object.keys(value).filter(key => value[key]) : [];
  return (
    <div className={css.demo}>
      <div className={css.bar}>
        <p className={css.state} aria-live="polite">{value ? `Allowed: ${on.join(", ")}` : "No choice yet"}</p>
        <Button variant="secondary" size="sm" disabled={!value} onClick={() => setValue(null)}>Ask again</Button>
      </div>
      <article className={css.page}>
        <h3>Packing fragile orders</h3>
        <p>Wrap each item on its own and leave two fingers of space on every side of the box. Fill the gaps with paper, then close the box and shake it once. If something moves, add more paper.</p>
        <p>Put the order number on two sides, so the driver can read it however the box is stacked.</p>
      </article>
      <CookieConsent contained value={value} onChange={setValue} />
    </div>
  );
}
```
