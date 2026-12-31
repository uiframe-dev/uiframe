"use client";

import { useEffect, useRef, useState } from "react";
import { Combobox } from "../Combobox";
import css from "./Combobox.module.css";

const countries = [
  "Argentina", "Australia", "Austria", "Belgium", "Brazil", "Canada", "Chile", "Denmark", "Estonia", "Finland", "France", "Germany",
  "Greece", "Iceland", "India", "Ireland", "Italy", "Japan", "Kenya", "Mexico", "Netherlands", "New Zealand", "Norway", "Poland",
  "Portugal", "Singapore", "South Korea", "Spain", "Sweden", "Switzerland", "Türkiye", "United Kingdom", "United States", "Uruguay"
];
const customers = [
  { value: "c-104", label: "Amara Osei", description: "amara@northfield.example" },
  { value: "c-117", label: "Daniel Ferreira", description: "daniel@harborline.example" },
  { value: "c-121", label: "Elif Demir", description: "elif@papertrail.example" },
  { value: "c-133", label: "Ingrid Solberg", description: "ingrid@fjordworks.example" },
  { value: "c-140", label: "Mateo Rojas", description: "mateo@altamar.example" },
  { value: "c-152", label: "Priya Raman", description: "priya@lanternlab.example" }
];

export default function ComboboxDemo() {
  // Stands in for a server that takes a moment to answer.
  const [found, setFound] = useState(customers);
  const [busy, setBusy] = useState(false);
  const [billing, setBilling] = useState("");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function search(text: string) {
    window.clearTimeout(timer.current);
    setBusy(true);
    timer.current = window.setTimeout(() => {
      const words = text.trim().toLowerCase();
      setFound(customers.filter(item => `${item.label} ${item.description}`.toLowerCase().includes(words)));
      setBusy(false);
    }, 500);
  }
  return (
    <div className={css.grid}>
      <Combobox label="Country" options={countries} defaultValue="Portugal" />
      <Combobox label="Customer" options={found} onSearch={search} busy={busy} placeholder="Search by name or email"
        hint="Searches as you type" empty="No customer with that name or email" />
      <Combobox label="Billing country" options={countries} value={billing} onChange={setBilling} required
        error={billing ? undefined : "Choose a country to calculate tax"} />
      <Combobox label="Home market" options={countries} defaultValue="Norway" disabled />
    </div>
  );
}
