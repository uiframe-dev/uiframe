"use client";

import { useState } from "react";
import { BarChart, type BarChartDatum } from "../BarChart";
import { Segmented } from "../Field";
import css from "./BarChart.module.css";

const counts = [38, 41, 29, 46, 21, 14, 52, 44, 49, 37, 55, 24, 18, 61, 47, 53, 42, 58, 27, 19, 66, 51, 57, 45, 63, 30, 22, 71, 54, 62];
const start = Date.UTC(2026, 8, 1);
const format = (time: number, options: Intl.DateTimeFormatOptions) => new Date(time).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
const month = counts.map((value, i) => {
  const time = start + i * 86_400_000;
  return { key: new Date(time).toISOString().slice(0, 10), label: format(time, { weekday: "short", month: "short", day: "numeric" }), time, value };
});
const ranges: Record<string, { period: string; data: BarChartDatum[] }> = {
  "7 days": { period: "Sep 24 to 30, 2026", data: month.slice(-7).map(day => ({ ...day, axisLabel: format(day.time, { weekday: "short" }) })) },
  "14 days": { period: "Sep 17 to 30, 2026", data: month.slice(-14).map(day => ({ ...day, axisLabel: format(day.time, { day: "numeric" }) })) },
  "30 days": { period: "September 2026", data: month.map(day => ({ ...day, axisLabel: format(day.time, { day: "numeric" }) })) }
};

export default function BarChartDemo() {
  const [range, setRange] = useState("14 days");
  return (
    <div className={css.demo}>
      <Segmented label="Range" value={range} onChange={setRange} options={Object.keys(ranges)} />
      <div className={css.card}><BarChart label="Tickets resolved" unit="tickets" {...ranges[range]} /></div>
    </div>
  );
}
