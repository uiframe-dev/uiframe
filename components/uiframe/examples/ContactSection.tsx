"use client";

import { useRef, useState } from "react";
import { BookOpen01Icon, BubbleChatIcon, CallIcon, Clock01Icon, Mail01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ContactSection, type ContactSectionChannel, type ContactSectionOffice } from "../ContactSection";
import { glyph } from "../core";
import { Segmented } from "../Field";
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
