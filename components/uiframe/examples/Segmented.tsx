"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import css from "./Segmented.module.css";

const ranges: Record<string, { days: string; visits: number[] }> = {
  Day: { days: "Today, by three hours", visits: [12, 8, 21, 46, 58, 51, 37, 19] },
  Week: { days: "Monday to Sunday", visits: [212, 248, 231, 264, 239, 118, 96] },
  Month: { days: "Last four weeks", visits: [1180, 1304, 1257, 1408] }
};

export default function SegmentedDemo() {
  const [range, setRange] = useState("Week");
  const [queue, setQueue] = useState("open");
  const [warm, setWarm] = useState("");
  const [density, setDensity] = useState("comfortable");
  const { days, visits } = ranges[range];
  const top = Math.max(...visits);
  return (
    <div className={css.demo}>
      <div className={css.inbox}>
        <Segmented label="Tickets" width="content" value={queue} onChange={setQueue} onOptionIntent={setWarm} onOptionIntentEnd={() => setWarm("")}
          options={[{ value: "open", label: "Open", accessory: 12 }, { value: "waiting", label: "Waiting", accessory: 4 }, { value: "closed", label: "Closed" }]} />
        <span>{warm && warm !== queue ? `Getting the ${warm} tickets ready` : `Showing the ${queue} tickets`}</span>
      </div>
      <Segmented label="Time range" value={range} onChange={setRange} options={Object.keys(ranges)} />
      <div className={css.card}>
        <b>{visits.reduce((sum, count) => sum + count, 0).toLocaleString("en-US")} visits</b>
        <span>{days}</span>
        <div className={css.bars} data-density={density} aria-hidden="true">
          {visits.map((count, index) => <i key={range + index} style={{ height: Math.round(count / top * 100) + "%" }} />)}
        </div>
      </div>
      <Segmented label="Bar spacing" value={density} onChange={setDensity}
        options={[{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]} />
      <Segmented label="Plan, not editable" value="Team" onChange={() => {}} disabled options={["Solo", "Team"]} />
    </div>
  );
}
