"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Archive02Icon, Delete02Icon, Key01Icon } from "@hugeicons/core-free-icons";
import { ConfirmMorph } from "../ConfirmMorph";
import css from "./ConfirmMorph.module.css";

const icon = (mark: typeof Delete02Icon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function ConfirmMorphDemo() {
  const [tries, setTries] = useState(0);
  return (
    <dl className={css.card}>
      <div>
        <dt>Press to answer</dt>
        <dd><ConfirmMorph label="Delete files" icon={icon(Delete02Icon)} prompt="Delete 3 files?" onConfirm={() => wait(1000)} onUndo={() => wait(700)} /></dd>
      </div>
      <div>
        <dt>Hold to answer</dt>
        <dd><ConfirmMorph label="Revoke key" icon={icon(Key01Icon)} mode="hold" confirmLabel="Revoke" pendingLabel="Revoking" doneLabel="Revoked" onConfirm={() => wait(900)} /></dd>
      </div>
      <div>
        <dt>Time to cancel</dt>
        <dd><ConfirmMorph label="Clear history" mode="countdown" confirmLabel="Clear" pendingLabel="Clearing" doneLabel="Cleared" onConfirm={() => wait(800)} /></dd>
      </div>
      <div>
        <dt>Fails, then works</dt>
        <dd>
          <ConfirmMorph
            tone="neutral" label="Archive board" icon={icon(Archive02Icon)} confirmLabel="Archive" pendingLabel="Archiving" doneLabel="Archived"
            onConfirm={async () => { await wait(900); setTries(now => now + 1); if (tries % 2 === 0) throw new Error("offline"); }} onUndo={() => wait(600)}
          />
        </dd>
      </div>
    </dl>
  );
}
