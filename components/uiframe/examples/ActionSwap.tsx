"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { MailSend01Icon, Notification03Icon, Tick02Icon, UserAdd01Icon, UserCheck01Icon } from "@hugeicons/core-free-icons";
import { ActionSwap } from "../ActionSwap";
import { Avatar } from "../Avatar";
import css from "./ActionSwap.module.css";

const icon = (mark: typeof Tick02Icon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;
const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function ActionSwapDemo() {
  const [tries, setTries] = useState(0);
  return (
    <ul className={css.list}>
      <li>
        <Avatar decorative name="Oona Lindqvist" /><span><b>Oona Lindqvist</b><small>Writes the weekly notes</small></span>
        <ActionSwap states={[
          { id: "follow", label: "Follow", icon: icon(UserAdd01Icon), tone: "accent" },
          { id: "following", label: "Following", icon: icon(UserCheck01Icon), tone: "quiet" }
        ]} />
      </li>
      <li>
        <Avatar decorative name="Tomas Reyes" /><span><b>Tomas Reyes</b><small>Not on the team yet</small></span>
        <ActionSwap
          onAction={next => next.id === "sent" ? wait(1100) : undefined}
          states={[
            { id: "idle", label: "Send invite", icon: icon(MailSend01Icon) },
            { id: "sent", label: "Sent", icon: icon(Tick02Icon), tone: "success", pendingLabel: "Sending", holdFor: 2200 }
          ]}
        />
      </li>
      <li>
        <Avatar decorative name="Release notes" shape="square" /><span><b>Release notes</b><small>The first try fails here</small></span>
        <ActionSwap
          onAction={async () => { await wait(900); setTries(now => now + 1); if (tries === 0) throw new Error("offline"); }}
          states={[
            { id: "off", label: "Notify me", icon: icon(Notification03Icon) },
            { id: "on", label: "Subscribed", icon: icon(Tick02Icon), tone: "success" }
          ]}
        />
      </li>
    </ul>
  );
}
