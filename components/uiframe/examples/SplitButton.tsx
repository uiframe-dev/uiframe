"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Csv01Icon, Download04Icon, File01Icon, Pdf01Icon, SentIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { SplitButton } from "../SplitButton";
import css from "./SplitButton.module.css";

const icon = (mark: typeof SentIcon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;

export default function SplitButtonDemo() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [format, setFormat] = useState("PDF");
  const [note, setNote] = useState("Invoice 1048 is a draft");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function send() {
    if (sent) return;
    setSending(true);
    timer.current = window.setTimeout(() => {
      setSending(false); setSent(true); setNote("Invoice 1048 was sent to Harbour Studio");
      timer.current = window.setTimeout(() => setSent(false), 2400);
    }, 1200);
  }
  return (
    <div className={css.wrap}>
      <div className={css.row}>
        <SplitButton
          label={sent ? "Sent" : "Send invoice"} icon={icon(sent ? Tick02Icon : SentIcon)} loading={sending} onClick={send} menuLabel="More ways to send"
          items={[
            { label: "Send a test to me", onSelect: () => setNote("A test copy is on its way to you") },
            { label: "Schedule for Monday", description: "Goes out at 09:00", onSelect: () => setNote("Scheduled for Monday, 09:00") },
            { type: "separator" },
            { label: "Mark as sent", onSelect: () => setNote("Marked as sent. No email went out") }
          ]}
        />
        <SplitButton
          variant="secondary" label={`Export ${format}`} icon={icon(Download04Icon)} menuLabel="Choose a format"
          onClick={() => setNote(`Exported as ${format}`)}
          items={[
            { label: "PDF document", icon: icon(Pdf01Icon), onSelect: () => setFormat("PDF") },
            { label: "CSV table", icon: icon(Csv01Icon), onSelect: () => setFormat("CSV") },
            { label: "Plain text", icon: icon(File01Icon), onSelect: () => setFormat("text") }
          ]}
        />
      </div>
      <div className={css.row}>
        <SplitButton variant="secondary" size="sm" label="Approve" items={[{ label: "Approve with a note" }, { label: "Decline", destructive: true }]} />
        <SplitButton size="sm" label="Publish" disabled items={[{ label: "Publish later" }]} />
      </div>
      <p className={css.note} role="status">{note}</p>
    </div>
  );
}
