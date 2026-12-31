"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { Streamgraph, type StreamgraphDatum } from "../Streamgraph";
import css from "./Streamgraph.module.css";

const series = [
  { key: "billing", label: "Billing" }, { key: "access", label: "Sign-in" }, { key: "exports", label: "Exports" },
  { key: "mobile", label: "Mobile app" }, { key: "other", label: "Other" }
];
const bump = (i: number, centre: number, width: number, size: number) => size * Math.exp(-(((i - centre) / width) ** 2));
const year: StreamgraphDatum[] = Array.from({ length: 52 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 0, 5) + i * 7 * 86_400_000);
  const name = date.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
  return {
    key: "w" + i, label: "Week of " + name, axisLabel: name,
    values: {
      billing: Math.round(34 + bump(i, 12, 6, 46) + bump(i, 39, 7, 38)), access: Math.round(22 + bump(i, 20, 5, 52) + Math.sin(i / 3) * 5),
      exports: Math.round(18 + bump(i, 31, 7, 40)), mobile: Math.round(10 + i * .7 + bump(i, 46, 5, 30)), other: Math.round(16 + Math.sin(i / 4) * 6)
    }
  };
});

export default function StreamgraphDemo() {
  const [range, setRange] = useState("Year");
  return (
    <div className={css.demo}>
      <Segmented label="Range" value={range} onChange={setRange} options={["Quarter", "Half year", "Year"]} />
      <div className={css.card}>
        <Streamgraph
          label="Support tickets by topic" unit="tickets" categoryLabel="Week" series={series}
          data={year.slice(range === "Quarter" ? -13 : range === "Half year" ? -26 : 0)}
        />
      </div>
    </div>
  );
}
