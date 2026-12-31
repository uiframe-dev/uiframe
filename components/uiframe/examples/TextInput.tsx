"use client";

import { useState } from "react";
import { Field, TextInput } from "../Field";
import css from "./TextInput.module.css";

export default function TextInputDemo() {
  const [email, setEmail] = useState("dana@northfield");
  const [left, setLeft] = useState(true);
  const wrong = left && !!email && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email);
  const fault = /\s/.test(email) ? "Remove the space from the address" : "Enter a full address, such as dana@northfield.example";
  return (
    <div className={css.demo}>
      <Field label="Full name" hint="As it should appear on invoices.">
        <TextInput autoComplete="off" placeholder="Dana Whitlock" />
      </Field>
      <Field label="Work email" htmlFor="input-email" hint="We only use it for receipts."
        success={left && !!email && !wrong && "Looks right"} error={wrong ? fault : undefined}>
        <TextInput type="email" autoComplete="off" value={email} onBlur={() => setLeft(true)}
          onChange={event => { setEmail(event.target.value); if (!wrong) setLeft(false); }} />
      </Field>
      <Field label="Customer number" htmlFor="input-number" hint="Set when the record was created.">
        <TextInput readOnly value="C-20418" />
      </Field>
      <Field label="Discount code" disabled hint="Not available on this plan.">
        <TextInput placeholder="None" />
      </Field>
    </div>
  );
}
