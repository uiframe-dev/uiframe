"use client";

import { useState } from "react";
import { DonutChart } from "../DonutChart";
import { Segmented } from "../Field";
import css from "./DonutChart.module.css";

const names = { search: "Search", direct: "Direct", social: "Social", email: "Email", partner: "Partner links", ads: "Ads", print: "Print codes" };
const months: Record<string, number[]> = {
  September: [4210, 2380, 1190, 640, 420, 120, 90], October: [4680, 2210, 1760, 890, 460, 150, 110], November: [5120, 2640, 1480, 1310, 610, 170, 130]
};

export default function DonutChartDemo() {
  const [month, setMonth] = useState("November");
  const data = Object.entries(names).map(([key, label], i) => ({ key, label, value: months[month][i] }));
  return (
    <div className={css.demo}>
      <Segmented label="Month" value={month} onChange={setMonth} options={Object.keys(months)} />
      <div className={css.card}><DonutChart label="Visits by source" unit="visits" data={data} /></div>
    </div>
  );
}
