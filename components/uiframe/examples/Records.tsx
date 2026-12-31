"use client";

import { Badge, type BadgeTone } from "../Badge";
import { Records, type RecordColumn } from "../Records";
import css from "./Records.module.css";

type Project = { id: string; name: string; status: string; budget: number; due: string };
const rows: Project[] = [
  { id: "p1", name: "Warehouse move", status: "On track", budget: 18400, due: "2026-04-12" },
  { id: "p2", name: "Spring catalogue", status: "At risk", budget: 7250, due: "2026-03-28" },
  { id: "p3", name: "Customer portal", status: "On track", budget: 42900, due: "2026-08-03" },
  { id: "p4", name: "Office lease", status: "Blocked", budget: 26000, due: "2026-05-19" },
  { id: "p5", name: "Support handbook", status: "Done", budget: 3100, due: "2026-02-06" }
];
const tones: Record<string, BadgeTone> = { "On track": "blue", "At risk": "amber", Blocked: "red", Done: "green" };
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const columns: RecordColumn<Project>[] = [
  { key: "name", label: "Project", width: "34%" },
  { key: "status", label: "Status", render: value => <Badge tone={tones[String(value)]} dot>{String(value)}</Badge> },
  { key: "budget", label: "Budget", numeric: true, render: value => "$" + Number(value).toLocaleString("en-US") },
  { key: "due", label: "Due", numeric: true, render: value => day.format(new Date(String(value))) }
];

export default function RecordsDemo() {
  return (
    <div className={css.demo}>
      <Records caption="Projects" columns={columns} rows={rows} rowKey="id" selectable defaultSelectedKeys={["p2"]}
        defaultSort={{ key: "due", direction: "asc" }} itemName={{ one: "project", other: "projects" }} />
    </div>
  );
}
