"use client";

import { useState } from "react";
import { ChipGroup } from "../ChipGroup";
import css from "./ChipGroup.module.css";

const topics = [
  { value: "billing", label: "Billing", count: 48 }, { value: "delivery", label: "Delivery", count: 31 },
  { value: "returns", label: "Returns", count: 22 }, { value: "account", label: "Account access", count: 17 },
  { value: "quality", label: "Product quality", count: 14 }, { value: "warranty", label: "Warranty", count: 9 },
  { value: "invoices", label: "Invoices", count: 8 }, { value: "feedback", label: "Feedback", count: 5 },
  { value: "partners", label: "Partners", count: 3 }
];

export default function ChipGroupDemo() {
  const [chosen, setChosen] = useState<string[]>(["delivery"]);
  const total = topics.filter(topic => !chosen.length || chosen.includes(topic.value)).reduce((sum, topic) => sum + topic.count, 0);
  return (
    <div className={css.card}>
      <div className={css.block}>
        <p className={css.title}>Topics</p>
        <ChipGroup label="Topics" options={topics} value={chosen} onChange={setChosen} maxVisible={5} />
        <p className={css.note} role="status">{total} open tickets</p>
      </div>
      <div className={css.block}>
        <p className={css.title}>Priority</p>
        <ChipGroup label="Priority" multiple={false} defaultValue={["High"]}
          options={["Urgent", "High", "Normal", { value: "Low", label: "Low", disabled: true }]} />
      </div>
    </div>
  );
}
