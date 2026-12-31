"use client";

import { useState } from "react";
import { Button } from "../Button";
import { CookieConsent, type CookieConsentValue } from "../CookieConsent";
import css from "./CookieConsent.module.css";

export default function CookieConsentDemo() {
  const [value, setValue] = useState<CookieConsentValue | null>(null);
  const on = value ? Object.keys(value).filter(key => value[key]) : [];
  return (
    <div className={css.demo}>
      <div className={css.bar}>
        <p className={css.state} aria-live="polite">{value ? `Allowed: ${on.join(", ")}` : "No choice yet"}</p>
        <Button variant="secondary" size="sm" disabled={!value} onClick={() => setValue(null)}>Ask again</Button>
      </div>
      <article className={css.page}>
        <h3>Packing fragile orders</h3>
        <p>Wrap each item on its own and leave two fingers of space on every side of the box. Fill the gaps with paper, then close the box and shake it once. If something moves, add more paper.</p>
        <p>Put the order number on two sides, so the driver can read it however the box is stacked.</p>
      </article>
      <CookieConsent contained value={value} onChange={setValue} />
    </div>
  );
}
