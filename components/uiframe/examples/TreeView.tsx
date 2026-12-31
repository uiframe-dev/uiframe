"use client";

import { useState } from "react";
import { TreeView, type TreeViewNode } from "../TreeView";
import css from "./TreeView.module.css";

const nodes: TreeViewNode[] = [
  { id: "contracts", label: "Contracts", trailing: "5", children: [
    { id: "contracts/2026", label: "2026", children: [
      { id: "contracts/2026/lease", label: "Harbour Street lease renewal.pdf" },
      { id: "contracts/2026/courier", label: "Courier agreement.pdf" },
      { id: "contracts/2026/cleaning", label: "Cleaning services.pdf" }
    ] },
    { id: "contracts/archive", label: "Archive", children: [
      { id: "contracts/archive/2024", label: "Printer lease 2024.pdf" },
      { id: "contracts/archive/2023", label: "Storage unit 2023.pdf" }
    ] }
  ] },
  { id: "invoices", label: "Invoices", trailing: "3", children: [
    { id: "invoices/1042", label: "INV-1042.pdf" },
    { id: "invoices/1041", label: "INV-1041.pdf" },
    { id: "invoices/1040", label: "INV-1040.pdf" }
  ] },
  { id: "photos", label: "Site photos", trailing: "0", children: [] },
  { id: "handbook", label: "Staff handbook.docx" },
  { id: "budget", label: "Budget draft.xlsx" }
];

export default function TreeViewDemo() {
  const [selected, setSelected] = useState<string | null>("contracts/2026/courier");
  return (
    <div className={css.demo}>
      <TreeView nodes={nodes} label="Documents" defaultExpanded={["contracts", "contracts/2026"]} value={selected} onChange={setSelected} />
      <p>Selected: <span>{selected ?? "nothing"}</span></p>
    </div>
  );
}
