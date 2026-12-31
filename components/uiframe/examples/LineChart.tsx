"use client";

import { useState } from "react";
import { CountdownDigits } from "../CountdownDigits";
import { Segmented } from "../Field";
import { LineChart, type LineChartDatum } from "../LineChart";
import css from "./LineChart.module.css";

const end = Date.UTC(2026, 10, 30);
const name = (time: number, weekday: boolean) =>
  new Date(time).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", weekday: weekday ? "short" : undefined });
const all: LineChartDatum[] = Array.from({ length: 90 }, (_, i) => {
  const time = end - (89 - i) * 86_400_000, day = new Date(time).getUTCDay(), weekend = day === 0 || day === 6;
  const wave = Math.sin(i / 6) * 60 + Math.sin(i / 2.3) * 34;
  return {
    key: String(time), label: name(time, true), axisLabel: name(time, false),
    values: { web: Math.round((620 + i * 6.4 + wave) * (weekend ? .74 : 1)), mobile: Math.round((280 + i * 4.4 + wave * .5) * (weekend ? 1.14 : 1)), target: 760 + i * 4 }
  };
});
const series = [{ key: "web", label: "Web" }, { key: "mobile", label: "Mobile" }, { key: "target", label: "Web target", dashed: true, color: "neutral" }];

export default function LineChartDemo() {
  const [range, setRange] = useState("30");
  const [active, setActive] = useState<LineChartDatum | null>(null);
  const data = all.slice(-Number(range)), shown = active ?? data[data.length - 1];
  return (
    <div className={css.demo}>
      <Segmented
        label="Range" value={range} onChange={setRange}
        options={[{ value: "14", label: "14 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]}
      />
      <div className={css.card}>
        <div className={css.head}>
          <span>Sessions, {shown.label}</span>
          <strong><CountdownDigits value={((shown.values.web ?? 0) + (shown.values.mobile ?? 0)).toLocaleString("en-US")} /></strong>
        </div>
        <LineChart label="Sessions by platform" data={data} series={series} onActiveChange={(_, datum) => setActive(datum)} />
      </div>
    </div>
  );
}
