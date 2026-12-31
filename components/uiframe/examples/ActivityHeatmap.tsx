"use client";

import { useState } from "react";
import { ActivityHeatmap, type ActivityHeatmapDay } from "../ActivityHeatmap";
import { Segmented } from "../Field";
import css from "./ActivityHeatmap.module.css";

function year(of: number, seed: number) {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const days: ActivityHeatmapDay[] = [];
  for (let time = Date.UTC(of, 0, 1), i = 0; new Date(time).getUTCFullYear() === of; time += 86_400_000, i++) {
    const weekday = new Date(time).getUTCDay(), weekend = weekday === 0 || weekday === 6;
    const pace = 5 + Math.sin(i / 26 + of) * 3.4 + i / 120, quiet = random() < (weekend ? .72 : .14) || (i > 212 && i < 226);
    days.push({ date: new Date(time).toISOString().slice(0, 10), count: quiet ? 0 : Math.max(1, Math.round(pace * (weekend ? .4 : 1) * (.35 + random() * 1.3))) });
  }
  return days;
}
const years: Record<string, ActivityHeatmapDay[]> = { "2025": year(2025, 2100), "2026": year(2026, 88000) };

export default function ActivityHeatmapDemo() {
  const [shown, setShown] = useState("2026");
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <div className={css.card}>
      <ActivityHeatmap
        days={years[shown]} label={`Deploys in ${shown}`} period={shown} unit={{ one: "deploy", other: "deploys" }} weekStartsOn={1}
        selectedDate={selected} onSelectDate={date => setSelected(date === selected ? null : date)}
        actions={<div className={css.years}><Segmented label="Year" value={shown} onChange={setShown} options={Object.keys(years)} /></div>}
      />
    </div>
  );
}
