"use client";

import { useState } from "react";
import { Checkbox } from "../Checkbox";
import css from "./Checkbox.module.css";

const columns = [
  { key: "contact", label: "Contact details", description: "Name, email and phone number" },
  { key: "orders", label: "Order history", description: "Every order with its status and total" },
  { key: "notes", label: "Internal notes", description: "Only visible to your team" }
];

export default function CheckboxDemo() {
  const [picked, setPicked] = useState<string[]>(["contact", "orders"]);
  const [share, setShare] = useState(false);
  const all = picked.length === columns.length;
  const blocked = share && picked.includes("notes");
  return (
    <div className={css.card}>
      <div className={css.head}>
        <Checkbox label="Include in export" checked={all} indeterminate={picked.length > 0 && !all}
          onChange={() => setPicked(all ? [] : columns.map(column => column.key))} />
      </div>
      <div className={css.list}>
        {columns.map(column => (
          <Checkbox key={column.key} label={column.label} description={column.description} checked={picked.includes(column.key)}
            onChange={on => setPicked(on ? [...picked, column.key] : picked.filter(key => key !== column.key))} />
        ))}
        <Checkbox label="Payment details" description="Needs the billing role" disabled />
      </div>
      <div className={css.foot}>
        <Checkbox label="I may share this file outside the team" checked={share} onChange={setShare} invalid={blocked}
          description={blocked ? "Internal notes cannot leave the team. Leave them out or keep the file inside." : "Adds a public link to the export"} />
      </div>
    </div>
  );
}
