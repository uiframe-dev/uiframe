"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { Gauge, type GaugeBand } from "../Gauge";
import css from "./Gauge.module.css";

const bands: GaugeBand[] = [
  { from: 0, tone: "green", label: "Healthy" }, { from: 70, tone: "amber", label: "Filling up" }, { from: 90, tone: "red", label: "Critical" }
];
const volumes: Record<string, { value: number; detail: string }> = {
  Media: { value: 48, detail: "240 of 500 GB" }, Backups: { value: 76, detail: "380 of 500 GB" }, Logs: { value: 94, detail: "470 of 500 GB" }
};

export default function GaugeDemo() {
  const [volume, setVolume] = useState("Backups");
  return (
    <div className={css.demo}>
      <Segmented label="Storage volume" value={volume} onChange={setVolume} options={Object.keys(volumes)} />
      <div className={css.card}>
        <Gauge label="Storage used" {...volumes[volume]} bands={bands} />
        <Gauge label="Response time" value={184} max={400} unit="ms" formatValue={value => String(Math.round(value))} detail="Median, last hour" />
      </div>
    </div>
  );
}
