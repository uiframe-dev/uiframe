"use client";

import { ComparisonTable, type ComparisonTableColumn, type ComparisonTableSection } from "../ComparisonTable";
import css from "./ComparisonTable.module.css";

const columns: ComparisonTableColumn[] = [
  { id: "app", name: "Ledgerling", caption: "Example product", highlight: true },
  { id: "sheet", name: "Spreadsheet", caption: "Shared file" },
  { id: "custom", name: "Custom build", caption: "Your own code" }
];
const sections: ComparisonTableSection[] = [
  { id: "work", title: "Daily work", rows: [
    { id: "search", feature: "Search and filters", values: { app: true, sheet: true, custom: true } },
    { id: "conflict", feature: "Edit conflicts", hint: "Two people save at once", values: { app: true, sheet: { value: "partial", note: "Cell by cell" }, custom: false } },
    { id: "views", feature: "Saved views", values: { app: true, sheet: "partial", custom: false } },
    { id: "phone", feature: "Phone layout", values: { app: true, sheet: "partial", custom: "partial" } }
  ] },
  { id: "control", title: "Control", rows: [
    { id: "roles", feature: "Roles", values: { app: "3 roles", sheet: "2 roles", custom: "Any" } },
    { id: "history", feature: "Change history", values: { app: true, sheet: true, custom: false } },
    { id: "export", feature: "CSV export", values: { app: true, sheet: true, custom: true } },
    { id: "logic", feature: "Custom rules", values: { app: false, sheet: "partial", custom: true } }
  ] }
];

export default function ComparisonTableDemo() {
  return (
    <div className={css.frame}>
      <ComparisonTable title="Three ways to keep records" description="An illustrative comparison with an invented product." columns={columns} sections={sections}
        action={{ label: "Try it", onClick: () => new Promise(resolve => setTimeout(resolve, 900)) }} maxHeight="min(500px, 72vh)" />
    </div>
  );
}
