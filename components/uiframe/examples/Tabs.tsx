"use client";

import { useState } from "react";
import { Tabs } from "../Tabs";
import css from "./Tabs.module.css";

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function TabsDemo() {
  const [month, setMonth] = useState("March");
  return (
    <div className={css.stage}>
      <div className={css.card}>
        <Tabs
          label="Customer" defaultValue="overview"
          items={[
            { value: "overview", label: "Overview", content: <p className={css.copy}>Customer since 2021. Two contacts, one active contract that renews on 1&nbsp;September.</p> },
            { value: "orders", label: "Orders", count: 3, content: (
              <ul className={css.list}>
                {[["UF-20418", "€248.60"], ["UF-20377", "€96.00"], ["UF-20102", "€1,310.25"]].map(([id, total]) => <li key={id}><span>{id}</span><span>{total}</span></li>)}
              </ul>
            ) },
            { value: "notes", label: "Notes", content: <p className={css.copy}>Prefers a call before delivery. Ask for the site manager.</p> },
            { value: "audit", label: "Audit", disabled: true, content: null }
          ]}
        />
      </div>
      <Tabs variant="line" label="Month" value={month} onChange={setMonth} items={months.map(name => ({ value: name, label: name }))} />
      <p className={css.copy} role="status">Showing {month}</p>
    </div>
  );
}
