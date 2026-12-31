"use client";

import { useState } from "react";
import { BrushChart, type BrushChartRange } from "../BrushChart";
import { Button } from "../Button";
import css from "./BrushChart.module.css";

const day = 86_400_000, end = Date.UTC(2026, 10, 30), length = 540;
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const data = Array.from({ length }, (_, i) => {
  const date = end - (length - 1 - i) * day, weekday = new Date(date).getUTCDay();
  const base = 900 + i * 2.6 + Math.sin(i / 38) * 210 + (i > 372 ? 260 : 0) - (i > 226 && i < 233 ? 620 : 0);
  return { date, value: Math.round(base * (weekday === 0 || weekday === 6 ? .74 : 1) + random() * 170) };
});
const events = [
  { date: data[229].date, label: "Queue outage", description: "Orders were delayed for six days" },
  { date: data[373].date, label: "New checkout", description: "Rolled out to every region" }
];
const presets: [string, BrushChartRange][] = [
  ["30 days", [end - 30 * day, end]], ["90 days", [end - 90 * day, end]], ["1 year", [end - 365 * day, end]], ["All", [data[0].date, end]]
];

export default function BrushChartDemo() {
  const [range, setRange] = useState<BrushChartRange>(presets[2][1]);
  return (
    <div className={css.card}>
      <div className={css.head}>
        <strong>Orders per day</strong>
        <div className={css.presets} role="group" aria-label="Range">
          {presets.map(([name, value]) => {
            const on = value[0] === range[0] && value[1] === range[1];
            return <Button key={name} size="sm" variant={on ? "secondary" : "ghost"} aria-pressed={on} onClick={() => setRange(value)}>{name}</Button>;
          })}
        </div>
      </div>
      <BrushChart label="Orders" formatDate={date => date.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" })} unit="orders" data={data} events={events} range={range} onRangeChange={setRange} />
    </div>
  );
}
