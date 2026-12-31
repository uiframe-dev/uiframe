"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { WaffleChart } from "../WaffleChart";
import css from "./WaffleChart.module.css";

const work = [["features", "New features"], ["fixes", "Bug fixes"], ["support", "Customer requests"], ["upkeep", "Upkeep"], ["research", "Research"]];
const quarters: Record<string, number[]> = { Q1: [412, 296, 188, 142, 62], Q2: [486, 212, 204, 118, 96], Q3: [538, 148, 172, 164, 128] };

export default function WaffleChartDemo() {
  const [quarter, setQuarter] = useState("Q1");
  return (
    <div className={css.demo}>
      <Segmented label="Quarter" value={quarter} onChange={setQuarter} options={Object.keys(quarters)} />
      <div className={css.card}>
        <WaffleChart label={`Engineering time, ${quarter} 2026`} unit="days" data={work.map(([key, label], i) => ({ key, label, value: quarters[quarter][i] }))} />
      </div>
    </div>
  );
}
