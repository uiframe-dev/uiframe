"use client";

import { useState } from "react";
import { ActionButton } from "../ActionButton";
import css from "./ActionButton.module.css";

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function ActionButtonDemo() {
  const [note, setNote] = useState("Autumn menu, 14\u00a0dishes. Last published 2\u00a0May.");
  const [tries, setTries] = useState(0);
  return (
    <div className={css.card}>
      <div className={css.text}>
        <span className={css.title}>Ready to publish</span>
        <span className={css.note} role="status">{note}</span>
      </div>
      <div className={css.row}>
        <ActionButton
          label="Publish menu" pendingLabel="Publishing" successLabel="Published"
          onAction={async () => { await wait(1300); setNote("Published just now. Guests see the new menu."); }}
        />
        <ActionButton variant="secondary" label="Save draft" pendingLabel="Saving" successLabel="Draft saved" trailing={null} onAction={() => wait(900)} />
        <ActionButton
          variant="secondary" label="Sync prices" pendingLabel="Syncing" successLabel="Prices synced"
          onAction={async () => { await wait(1000); setTries(now => now + 1); if (tries % 2 === 0) throw new Error("offline"); setNote("Prices match the till."); }}
          onError={() => setNote("The till did not answer. Nothing was changed.")}
        />
      </div>
    </div>
  );
}
