"use client";

import { useState } from "react";
import { PhoneInput, phoneInputFormat } from "../PhoneInput";
import css from "./PhoneInput.module.css";

export default function PhoneInputDemo() {
  const [phone, setPhone] = useState("+442079460182");
  const [complete, setComplete] = useState(true);
  return (
    <div className={css.stage}>
      <PhoneInput label="Contact number" value={phone} suggested={["GB", "IE", "US"]}
        onChange={(next, details) => { setPhone(next); setComplete(details.complete); }}
        hint={complete ? `Saved as ${phone}, shown as ${phoneInputFormat(phone)}` : "Paste an international number and the country follows"} />
      <PhoneInput label="Backup number" defaultCountry="TR" hint="Optional" />
      <PhoneInput label="Office line" defaultValue="+14155550132" error="This number is already on another contact" />
      <PhoneInput label="Account number on file" defaultValue="+33199005512" disabled />
    </div>
  );
}
