"use client";

import { useState } from "react";
import { BillingToggle, BillingTogglePrice } from "../BillingToggle";
import { Button } from "../Button";
import css from "./BillingToggle.module.css";

const plans = [
  { name: "Studio", note: "For one team and its clients", monthly: 20, yearly: 16 },
  { name: "Agency", note: "For several teams with shared billing", monthly: 48, yearly: 38 }
];

export default function BillingToggleDemo() {
  const [period, setPeriod] = useState("yearly");
  const yearly = period === "yearly";
  return (
    <div className={css.stack}>
      <BillingToggle size="lg" value={period} onChange={setPeriod} options={[
        { value: "monthly", label: "Monthly" },
        { value: "yearly", label: "Yearly", badge: "Save 20%", activeBadge: "20% saved" }
      ]} />
      <div className={css.plans}>
        {plans.map((plan, index) => (
          <section key={plan.name} className={css.plan}>
            <h3>{plan.name}</h3>
            <p>{plan.note}</p>
            <BillingTogglePrice amount={yearly ? plan.yearly : plan.monthly} was={yearly ? plan.monthly : undefined}
              period={yearly ? "a month, billed yearly" : "a month"} />
            <Button variant={index ? "secondary" : "primary"}>Choose {plan.name}</Button>
          </section>
        ))}
      </div>
      <div className={css.row}>
        <BillingToggle label="Licence length" defaultValue="year" options={[
          { value: "quarter", label: "Quarter" }, { value: "year", label: "Year" }, { value: "forever", label: "Lifetime" }
        ]} />
        <BillingToggle label="Billing period, locked" disabled defaultValue="monthly" />
      </div>
    </div>
  );
}
