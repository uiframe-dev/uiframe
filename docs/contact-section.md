# Contact section

A checked contact form, a set of support channels, or offices with their local time.

- Name: `contact-section`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 25, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add contact-section
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/contact-section.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ContactSection } from "@/components/uiframe/ContactSection";
```

## Props

```ts
type ContactSectionProps = ContactSectionFormProps | ContactSectionChannelsProps | ContactSectionOfficesProps;

type ContactSectionFormProps = ContactSectionShared & {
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

type ContactSectionShared = {
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
};

type ContactSectionValues = { name: string; email: string; topic: string; message: string };

type ContactSectionChannelsProps = ContactSectionShared & {
  variant: "channels";
  channels: readonly ContactSectionChannel[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
};

type ContactSectionChannel = {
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

type CtaSectionActionConfig = {
  label: string;
  href?: string;
  /** Opens the link in a new tab. */
  external?: boolean;
  /** On a button, a returned promise shows the loading state until it settles. On a link, call
   *  `event.preventDefault()` to hand navigation to a router. */
  onClick?: (event: MouseEvent<HTMLElement>) => unknown;
};

type ContactSectionOfficesProps = ContactSectionShared & {
  variant: "offices";
  offices: readonly ContactSectionOffice[];
  locale?: string;
};

type ContactSectionOffice = {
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
```

## Example

Runs as it is after `add contact-section --example`, which also brings its stylesheet and sample data.

```tsx
import { useRef, useState } from "react";
import { BookOpen01Icon, BubbleChatIcon, CallIcon, Clock01Icon, Mail01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContactSection, type ContactSectionChannel, type ContactSectionOffice } from "@/components/uiframe/ContactSection";
import { glyph } from "@/components/uiframe/core";
import { Segmented } from "@/components/uiframe/Field";
import css from "./ContactSection.module.css";

const pause = () => new Promise(resolve => setTimeout(resolve, 900));

const channels: ContactSectionChannel[] = [
  { value: "chat", label: "Chat", meta: "Weekdays, 9 to 5", icon: <HugeiconsIcon icon={BubbleChatIcon} {...glyph} size={18} />,
    description: "Best for a quick question while you work. Keep the page open and you will see the reply here.", action: { label: "Start a chat", onClick: pause } },
  { value: "email", label: "Email", meta: "Any time", icon: <HugeiconsIcon icon={Mail01Icon} {...glyph} size={18} />,
    description: "Best when you have a screenshot or steps to share. Tell us what you expected and what happened instead.", contact: "support@example.com" },
  { value: "phone", label: "Phone", meta: "For urgent problems", icon: <HugeiconsIcon icon={CallIcon} {...glyph} size={18} />,
    description: "Call if nobody in your workspace can sign in or save.", contact: "+1 (555) 010-0142" },
  { value: "guides", label: "Guides", meta: "Read on your own", icon: <HugeiconsIcon icon={BookOpen01Icon} {...glyph} size={18} />,
    description: "Step-by-step answers about imports, roles and saved views.", action: { label: "Open the guides", onClick: pause } }
];
const offices: ContactSectionOffice[] = [
  { city: "Lisbon", timeZone: "Europe/Lisbon", address: ["Rua do Exemplo 10", "1000-000 Lisbon"], email: "lisbon@example.com" },
  { city: "Chicago", timeZone: "America/Chicago", address: ["200 Sample Avenue", "Chicago, IL 60000"], email: "chicago@example.com" },
  { city: "Osaka", timeZone: "Asia/Tokyo", address: ["3-1 Example-cho", "Osaka 530-0000"], email: "osaka@example.com" }
];

export default function ContactSectionDemo() {
  const [variant, setVariant] = useState("form");
  const failNext = useRef(true);
  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={variant} onChange={setVariant}
          options={[{ value: "form", label: "Form" }, { value: "channels", label: "Channels" }, { value: "offices", label: "Offices" }]} />
      </div>
      <div className={css.frame}>
        {variant === "form" && (
          <ContactSection description="Tell us what you're working on and where you got stuck."
            facts={[
              { icon: <HugeiconsIcon icon={Clock01Icon} {...glyph} />, text: "Messages are read on weekdays" },
              { icon: <HugeiconsIcon icon={Mail01Icon} {...glyph} />, text: "help@example.com", copy: "help@example.com" }
            ]}
            footnote="Demo form. The first attempt fails on purpose; nothing is sent."
            onSubmit={async () => { await pause(); if (failNext.current) { failNext.current = false; throw new Error("Demo failure"); } }}
            successMessage="This is where your visitor sees that it worked." />
        )}
        {variant === "channels" && <ContactSection variant="channels" title="Pick a way to reach us" channels={channels} />}
        {variant === "offices" && <ContactSection variant="offices" title="Our offices" description="Sample addresses with live local time." offices={offices} />}
      </div>
    </div>
  );
}
```
