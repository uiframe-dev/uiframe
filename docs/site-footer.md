# Site footer

A page ending with link columns, legal links and an optional newsletter form, in three layouts.

- Name: `site-footer`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 11, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add site-footer
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/site-footer.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SiteFooter } from "@/components/uiframe/SiteFooter";
```

## Props

```ts
type SiteFooterProps = {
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

type SiteFooterVariant = "columns" | "minimal" | "wordmark";

type SiteFooterColumn = { title: string; links: readonly SiteFooterLink[] };

type SiteFooterLink = { label: string; href: string; external?: boolean };

type SiteFooterNewsletter = {
  label?: string;
  hint?: ReactNode;
  placeholder?: string;
  /** Receives a checked address. Reject to show the failure message; the address stays in the field. */
  onSubscribe: (email: string) => unknown;
  successMessage?: ReactNode;
  failureMessage?: ReactNode;
};
```

## Example

Runs as it is after `add site-footer --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Segmented } from "@/components/uiframe/Field";
import { SiteFooter, type SiteFooterProps, type SiteFooterVariant } from "@/components/uiframe/SiteFooter";
import css from "./SiteFooter.module.css";

const mark = <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h7v7H4zM13 13h7v7h-7z" /><path d="M13 4h7v7h-7zM4 13h7v7H4z" opacity=".35" /></svg>;

const content: SiteFooterProps = {
  brand: { name: "Ledgerling", href: "#", mark },
  tagline: "Customer records your whole team can keep up to date.",
  columns: [
    { title: "Product", links: [{ label: "Records", href: "#" }, { label: "Imports", href: "#" }, { label: "Permissions", href: "#" }, { label: "Changelog", href: "#" }] },
    { title: "Resources", links: [{ label: "Documentation", href: "#" }, { label: "Guides", href: "#" }, { label: "API reference", href: "#", external: true }, { label: "Templates", href: "#" }] },
    { title: "Company", links: [{ label: "About", href: "#" }, { label: "Careers", href: "#" }, { label: "Security", href: "#" }, { label: "Contact", href: "#" }] }
  ],
  legal: [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }, { label: "Cookies", href: "#" }],
  socials: [{ label: "Forum", href: "#", external: true }, { label: "Podcast", href: "#", external: true }],
  status: { label: "Example status", tone: "green", href: "#" },
  year: 2026,
  onNavigate: (_, event) => event.preventDefault()
};

export default function SiteFooterDemo() {
  const [variant, setVariant] = useState<string>("columns");
  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={variant} onChange={setVariant}
          options={[{ value: "columns", label: "Columns" }, { value: "minimal", label: "Minimal" }, { value: "wordmark", label: "Wordmark" }]} />
      </div>
      <div className={css.frame}>
        <SiteFooter {...content} variant={variant as SiteFooterVariant}
          newsletter={variant === "columns" ? {
            hint: "Demo form. The address goes nowhere.",
            onSubscribe: () => new Promise(resolve => setTimeout(resolve, 900))
          } : undefined} />
      </div>
    </div>
  );
}
```
