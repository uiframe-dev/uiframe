"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Toast } from "../Toast";
import css from "./Toast.module.css";

const cases = {
  saved: { tone: "success", title: "Changes saved", description: "The delivery address is up to date." },
  offline: { tone: "warning", title: "You are offline", description: "Edits are kept here until the connection returns." },
  failed: { tone: "error", title: "Export failed", description: "The connection dropped halfway." },
  exported: { tone: "success", title: "Export ready", description: "412 rows are in your downloads." }
} as const;
type Case = keyof typeof cases;

export default function ToastDemo() {
  const [kind, setKind] = useState<Case>("saved");
  const [open, setOpen] = useState(true);
  const show = (next: Case) => { setKind(next); setOpen(true); };
  return (
    <div className={css.demo}>
      <div className={css.row}>
        <Button variant="secondary" onClick={() => show("saved")}>Save</Button>
        <Button variant="secondary" onClick={() => show("offline")}>Go offline</Button>
        <Button variant="secondary" onClick={() => show("failed")}>Export</Button>
      </div>
      <div className={css.stage}>
        <Toast inline position="bottom-center" open={open} onOpenChange={setOpen} duration={8000} {...cases[kind]}
          action={kind === "failed" ? { label: "Try again", onPress: () => show("exported") } : undefined} />
      </div>
    </div>
  );
}
