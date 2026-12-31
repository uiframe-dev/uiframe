"use client";

import { TagInput } from "../TagInput";
import css from "./TagInput.module.css";

export default function TagInputDemo() {
  return (
    <div className={css.stack}>
      <TagInput label="Labels" defaultValue={["wholesale", "net 30", "priority"]} hint="Press Enter or comma to add a label" />
      <TagInput label="Invite people" placeholder="name@company.com" max={5}
        validate={tag => /^\S+@\S+\.\S+$/.test(tag) ? undefined : `${tag} is not an email address`}
        hint="Paste a list to add everyone at once, up to 5" />
      <TagInput label="Synced from billing" defaultValue={["annual", "invoice"]} disabled />
    </div>
  );
}
