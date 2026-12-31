"use client";

import { useState } from "react";
import { Switch } from "../Switch";
import css from "./Switch.module.css";

export default function SwitchDemo() {
  const [email, setEmail] = useState(true);
  const [digest, setDigest] = useState(false);
  return (
    <div className={css.card}>
      <div className={css.row}>
        <Switch side="end" label="Email notifications" description="When someone assigns a record to you" checked={email} onChange={setEmail} />
      </div>
      <div className={css.row}>
        <Switch side="end" label="Weekly digest" description={email ? "A summary every Monday at 9:00" : "Turn on email notifications first"}
          checked={email && digest} disabled={!email} onChange={setDigest} />
      </div>
      <div className={css.row}>
        <Switch side="end" label="Show archived customers" defaultChecked />
      </div>
      <div className={css.row}>
        <Switch side="end" label="Two-step sign-in" description="Required by your workspace" checked disabled />
      </div>
    </div>
  );
}
