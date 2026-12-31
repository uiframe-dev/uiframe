"use client";

import { useState } from "react";
import { Field } from "../Field";
import { MultiSelect } from "../MultiSelect";
import css from "./MultiSelect.module.css";

const teams = ["Support", "Sales", "Finance", "Operations", "Engineering", "Design", "Legal"];
const events = [
  { value: "created", label: "Record created", group: "Records" },
  { value: "updated", label: "Record updated", group: "Records" },
  { value: "archived", label: "Record archived", group: "Records" },
  { value: "invited", label: "Person invited", group: "People" },
  { value: "removed", label: "Person removed", group: "People" },
  { value: "invoice", label: "Invoice paid", group: "Billing", disabled: true }
];

export default function MultiSelectDemo() {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <div className={css.grid}>
      <MultiSelect label="Teams with access" options={teams} defaultValue={["Support", "Sales", "Finance"]} hint="Admins always have access" />
      <MultiSelect label="Send a webhook when" options={events} value={chosen} onChange={setChosen} placeholder="Choose events" maxVisible={1}
        error={chosen.length ? undefined : "Choose at least one event"} />
      <MultiSelect label="Reviewers" options={["Amara Osei", "Daniel Ferreira", "Elif Demir", "Ingrid Solberg"]} maxVisible={1}
        defaultValue={["Amara Osei", "Elif Demir"]} />
      {/* Without a label of its own it takes the label, hint and state of the Field around it. */}
      <Field label="Regions" hint="Set by your plan" disabled>
        <MultiSelect options={["Europe", "Americas"]} defaultValue={["Europe"]} />
      </Field>
    </div>
  );
}
