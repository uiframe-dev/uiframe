"use client";

import { ExpandableText } from "../ExpandableText";
import css from "./ExpandableText.module.css";

export default function ExpandableTextDemo() {
  return (
    <div className={css.stage}>
      <section>
        <h3>Handover note</h3>
        <ExpandableText lines={3}>
          <p>The customer moved offices in February and two of the three delivery addresses on file are out of date. Harbour Row is correct; the others were removed from the account but still appear on older invoices.</p>
          <p>They asked for one invoice a month instead of one per order. Billing has agreed, starting with the April cycle. Until then, please keep sending separate invoices and mark each one with the order number.</p>
          <p>If anything about the contract comes up, <a href="#contract">read the summary</a> first.</p>
        </ExpandableText>
      </section>
      <section>
        <h3>Short note</h3>
        <ExpandableText lines={3}>Prefers a call before delivery.</ExpandableText>
      </section>
    </div>
  );
}
