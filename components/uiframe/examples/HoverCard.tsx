"use client";

import { HoverCard, HoverCardProfile } from "../HoverCard";
import css from "./HoverCard.module.css";

export default function HoverCardDemo() {
  return (
    <div className={css.note}>
      <p>
        <HoverCard content={
          <HoverCardProfile
            name="Ines Varga" role="Support lead, Accounts" bio="Looks after renewals and anything that needs a second pair of eyes."
            stats={[{ label: "Open cases", value: 12 }, { label: "Median reply", value: "2 h" }]} meta="Lisbon, 14:20 local time"
          />
        }><button type="button" className={css.link}>Ines Varga</button></HoverCard>
        {" moved this case to Billing."}
      </p>
      <p>
        <HoverCard content={
          <HoverCardProfile name="Tomas Reed" role="Billing specialist" stats={[{ label: "Open cases", value: 5 }, { label: "Median reply", value: "40 min" }]} meta="Working today until 17:00" />
        }><button type="button" className={css.link}>Tomas Reed</button></HoverCard>
        {" took over and called the customer."}
      </p>
      <p>
        <HoverCard side="top" content={
          <dl className={css.facts}>
            <div><dt>Status</dt><dd>Overdue by 6 days</dd></div><div><dt>Amount</dt><dd>€1,240.00</dd></div><div><dt>Sent to</dt><dd>accounts@alderhouse.example</dd></div>
          </dl>
        }><button type="button" className={css.link}>INV-3071</button></HoverCard>
        {" was sent to an old address."}
      </p>
    </div>
  );
}
