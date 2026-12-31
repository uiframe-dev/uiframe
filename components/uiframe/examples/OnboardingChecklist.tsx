"use client";

import { useRef } from "react";
import { OnboardingChecklist } from "../OnboardingChecklist";
import css from "./OnboardingChecklist.module.css";

const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

export default function OnboardingChecklistDemo() {
  const tried = useRef(false);
  return (
    <div className={css.demo}>
      <OnboardingChecklist title="Set up your workspace" defaultCompleted={["name"]} steps={[
        { id: "name", title: "Name your workspace" },
        { id: "import", title: "Import your customers", description: "Upload a CSV, or start with ten sample records.", actionLabel: "Import file", onAction: () => wait(1200) },
        { id: "mail", title: "Connect your mailbox", description: "Replies then appear on the customer they belong to.", actionLabel: "Connect", onAction: async () => {
          await wait(900);
          if (!tried.current) { tried.current = true; throw new Error("The mailbox did not answer. Try again."); }
        } },
        { id: "team", title: "Invite a teammate", description: "They can view records until you give them more access.", actionLabel: "Send invite", onAction: () => wait(800) }
      ]} />
    </div>
  );
}
