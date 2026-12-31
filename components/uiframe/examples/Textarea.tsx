"use client";

import { useState } from "react";
import { Field, Textarea } from "../Field";
import css from "./Textarea.module.css";

const limit = 160;

export default function TextareaDemo() {
  const [note, setNote] = useState("Call before 11. Ask for the loading bay on the north side, not the front desk.");
  const over = note.length - limit;
  return (
    <div className={css.demo}>
      <Field label="Delivery note" htmlFor="area-note" maxLength={limit} hint="The driver sees this on the day."
        error={over > 0 ? `Shorten it by ${over} ${over === 1 ? "character" : "characters"}` : undefined}>
        <Textarea value={note} onChange={event => setNote(event.target.value)} />
      </Field>
      <Field label="Internal comment" marked hint="Only your team sees this.">
        <Textarea rows={3} placeholder="Anything the next person should know" />
      </Field>
    </div>
  );
}
