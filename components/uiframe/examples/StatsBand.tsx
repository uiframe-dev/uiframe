"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { StatsBand, type StatsBandItem } from "../StatsBand";
import css from "./StatsBand.module.css";

const items: StatsBandItem[] = [
  { label: "Records kept", value: 128400, notation: "compact", decimals: 1, detail: "Across all workspaces", context: "Up from 96K in January",
    visual: { kind: "trend", summary: "Rising over twelve months", values: [71, 74, 73, 80, 84, 83, 91, 96, 101, 109, 118, 128] } },
  { label: "Service uptime", value: 99.95, decimals: 2, suffix: "%", detail: "Last 45 days", context: "Two days with short interruptions",
    visual: { kind: "days", summary: "43 of 45 days without an interruption", values: Array.from({ length: 45 }, (_, day) => day !== 12 && day !== 31) } },
  { label: "Typical search time", value: 84, suffix: "ms", detail: "Median of all searches", context: "The darker bars hold most searches",
    visual: { kind: "bars", summary: "Most searches finish between 40 and 120 milliseconds", marked: 5, values: [3, 9, 21, 34, 41, 38, 30, 22, 14, 9, 6, 4, 2, 1] } },
  { label: "Cities with a workspace", value: 14, detail: "On six continents", context: "Nairobi and Osaka are the newest",
    visual: { kind: "map", summary: "Fourteen cities spread over six continents", points: [
      [-122, 47], [-99, 19], [-74, 41], [-47, -23], [-9, 39], [13, 52], [29, 41], [37, -1], [18, -34], [77, 13], [104, 1], [135, 35], [151, -34], [175, -37]
    ] } }
];

export default function StatsBandDemo() {
  const [layout, setLayout] = useState("plain");
  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={layout} onChange={setLayout} options={[{ value: "plain", label: "Plain" }, { value: "divided", label: "Divided" }]} />
      </div>
      <div className={css.frame}>
        <StatsBand key={layout} layout={layout as "plain" | "divided"} title="A year in four numbers" description="One figure per question, with the picture behind it."
          items={items} note="Example data for this preview, not real measurements." />
      </div>
    </div>
  );
}
