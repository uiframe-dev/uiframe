"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CreditCardIcon, HelpCircleIcon, Settings01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { UserMenu } from "../UserMenu";
import css from "./UserMenu.module.css";

const icon = (mark: typeof UserIcon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;

export default function UserMenuDemo() {
  const [note, setNote] = useState("Open the account menu on the right.");
  const [signedIn, setSignedIn] = useState(true);
  const signIn = useRef<HTMLButtonElement>(null);
  const account = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  // The control that had focus is replaced on sign out and sign in, so focus follows to its successor.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (signedIn ? account : signIn).current?.focus({ preventScroll: true });
  }, [signedIn]);
  return (
    <div className={css.app}>
      <div className={css.bar}>
        <span className={css.brand}>Harbour</span>
        {signedIn ? (
          <UserMenu
            ref={account} showName user={{ name: "Mira Solberg", email: "mira.solberg@example.com", plan: "Team" }}
            defaultTheme="system" defaultStatus="online"
            onThemeChange={theme => setNote(`Theme set to ${theme}`)} onStatusChange={status => setNote(`Status set to ${status}`)}
            items={[
              { label: "Profile", icon: icon(UserIcon), onSelect: () => setNote("Profile opened") },
              { label: "Settings", icon: icon(Settings01Icon), shortcut: "⌘,", onSelect: () => setNote("Settings opened") },
              { label: "Billing", icon: icon(CreditCardIcon), onSelect: () => setNote("Billing opened") },
              { label: "Help", icon: icon(HelpCircleIcon), shortcut: "?", onSelect: () => setNote("Help opened") }
            ]}
            onSignOut={() => new Promise<void>(done => setTimeout(() => { moved.current = true; setSignedIn(false); setNote("You are signed out."); done(); }, 1200))}
          />
        ) : <Button ref={signIn} onClick={() => { moved.current = true; setSignedIn(true); setNote("Welcome back."); }}>Sign in</Button>}
      </div>
      <p className={css.note} role="status">{note}</p>
    </div>
  );
}
