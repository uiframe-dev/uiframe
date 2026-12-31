"use client";

import { useState } from "react";
import { Archive02Icon, CloudOffIcon, FileImportIcon, UserMultiple02Icon, Copy01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { glyph } from "../core";
import { FaqSection, type FaqSectionItem, type FaqSectionVariant } from "../FaqSection";
import { Segmented } from "../Field";
import css from "./FaqSection.module.css";

const sign = (icon: typeof Copy01Icon) => <HugeiconsIcon icon={icon} {...glyph} size={18} />;
const signs = [UserMultiple02Icon, CloudOffIcon, Archive02Icon, FileImportIcon, Copy01Icon].map(sign);
const items: FaqSectionItem[] = [
  { topic: "Records", question: "Can two people edit the same record?", answer: "Yes. If someone saves while you are editing, you see both versions and choose which one to keep. Nothing is overwritten silently." },
  { topic: "Records", question: "What happens when a save fails?", answer: "Your edits stay in the form. Fix the connection and press Try again; you don't need to type anything twice." },
  { topic: "Records", question: "Can I undo a deletion?", answer: "Deleted records move to the archive first. An admin can restore them from there." },
  { topic: "Imports", question: "Which files can I import?", answer: "CSV files with a header row. You match each column to a field and see a preview before anything is saved." },
  { topic: "Imports", question: "How are duplicates handled?", answer: "Rows with an email address that already exists are listed separately, so you can skip or merge them." },
  { topic: "Access", question: "Who can see a record?", answer: "Everyone in the workspace can view records. Only editors and admins can change them." },
  { topic: "Access", question: "Can I give someone read-only access?", answer: "Yes. Invite them as a viewer. They can search, filter and open records but not save changes." }
];

export default function FaqSectionDemo() {
  const [variant, setVariant] = useState<string>("accordion");
  const [asked, setAsked] = useState(false);
  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={variant} onChange={setVariant}
          options={[{ value: "accordion", label: "List" }, { value: "columns", label: "Topics" }, { value: "search", label: "Search" }]} />
      </div>
      <div className={css.frame}>
        <FaqSection key={variant} variant={variant as FaqSectionVariant} items={variant === "accordion" ? items.slice(0, 5).map((item, index) => ({ ...item, icon: signs[index] })) : items}
          title={variant === "columns" ? "Good questions" : undefined} description="How records, imports and access work."
          contact={{ title: "Still stuck?", description: "Tell us what you tried.", action: { label: asked ? "Demo only" : "Contact us", onClick: () => setAsked(true) } }} />
      </div>
    </div>
  );
}
