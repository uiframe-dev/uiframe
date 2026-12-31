"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { SiteFooter, type SiteFooterProps, type SiteFooterVariant } from "../SiteFooter";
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
