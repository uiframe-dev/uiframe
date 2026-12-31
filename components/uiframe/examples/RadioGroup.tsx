"use client";

import { useState } from "react";
import { RadioGroup } from "../RadioGroup";
import css from "./RadioGroup.module.css";

export default function RadioGroupDemo() {
  const [reason, setReason] = useState("");
  return (
    <div className={css.grid}>
      <RadioGroup label="Who can open this record" defaultValue="team" options={[
        { value: "me", label: "Only me", description: "Hidden from lists and search" },
        { value: "team", label: "My team", description: "Everyone in Customer support" },
        { value: "all", label: "Whole workspace", description: "Anyone who can sign in" },
        { value: "link", label: "Anyone with the link", description: "Turned off by an admin", disabled: true }
      ]} />
      <div className={css.stack}>
        <RadioGroup label="Language" defaultValue="English" inline options={["English", "Deutsch", "Türkçe"]} />
        <RadioGroup label="Reason for closing" flush value={reason} onChange={setReason}
          error={reason ? undefined : "Choose a reason to close the ticket"}
          options={["Solved", "Duplicate of another ticket", "No reply from the customer"]} />
      </div>
    </div>
  );
}
