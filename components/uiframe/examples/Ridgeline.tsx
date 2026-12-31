"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { Ridgeline, type RidgelineSeries } from "../Ridgeline";
import css from "./Ridgeline.module.css";

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
const sample = (centre: number, spread: number, second?: number) =>
  Array.from({ length: 160 }, (_, i) => Math.max(20, Math.round((second && i % 3 === 0 ? second : centre) + normal() * spread)));

const screens = ["Sign-in", "Search", "Dashboard", "Reports", "Checkout", "File upload", "Exports"];
const build = (shapes: number[][]): RidgelineSeries[] => shapes.map(([centre, spread, second], i) => ({ id: screens[i], label: screens[i], values: sample(centre, spread, second) }));
const releases: Record<string, RidgelineSeries[]> = {
  before: build([[120, 26], [168, 30], [232, 36, 340], [286, 44], [318, 40], [392, 52], [448, 54, 330]]),
  after: build([[104, 22], [118, 24], [176, 28], [204, 32, 300], [212, 28], [336, 46], [352, 44]])
};

export default function RidgelineDemo() {
  const [release, setRelease] = useState("before");
  return (
    <div className={css.demo}>
      <Segmented label="Release" value={release} onChange={setRelease} options={[{ value: "before", label: "Before caching" }, { value: "after", label: "After caching" }]} />
      <div className={css.card}><Ridgeline label="Response time by screen" unit="ms" categoryLabel="Screen" domain={[0, 640]} series={releases[release]} /></div>
    </div>
  );
}
