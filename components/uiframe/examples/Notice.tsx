"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../Button";
import { Notice, type NoticeTone } from "../Notice";
import css from "./Notice.module.css";

const sync: Record<"failed" | "trying" | "done", { tone: NoticeTone; title: string; body: string }> = {
  failed: { tone: "danger", title: "Couldn't save the address", body: "Your edits are still here. Check the connection, then try again; nothing has been sent yet." },
  trying: { tone: "info", title: "Saving the address", body: "This takes a moment." },
  done: { tone: "success", title: "Address saved", body: "The next delivery uses it." }
};

export default function NoticeDemo() {
  const [phase, setPhase] = useState<keyof typeof sync>("failed");
  const [card, setCard] = useState(true);
  const [round, setRound] = useState(0);
  const [news, setNews] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function retry() {
    setPhase("trying");
    timer.current = setTimeout(() => setPhase("done"), 1400);
  }
  const { tone, title, body } = sync[phase];
  const fresh = phase === "failed" && card && news;

  return (
    <div className={css.demo}>
      <div className={css.stack}>
        <Notice tone={tone} title={title}
          actions={phase === "failed" && <Button size="sm" variant="secondary" onClick={retry}>Try again</Button>}>{body}</Notice>
        <Notice open={card} onDismiss={() => setCard(false)} tone="warning" title="Your card expires on 31 March"
          actions={<Button size="sm" variant="secondary" onClick={() => setCard(false)}>Update card</Button>}>
          Change it before then to keep automatic invoices running.
        </Notice>
        <Notice key={round} defaultOpen onDismiss={() => setNews(false)} title="A new export format is available">
          Spreadsheets now keep your column order.
        </Notice>
      </div>
      <Button variant="secondary" size="sm" aria-disabled={fresh || undefined}
        onClick={() => { if (fresh) return; clearTimeout(timer.current); setPhase("failed"); setCard(true); setNews(true); if (!news) setRound(round + 1); }}>Start over</Button>
    </div>
  );
}
