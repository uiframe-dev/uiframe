"use client";

import { useState } from "react";
import { RangeHistogramSlider } from "../RangeHistogramSlider";
import type { SliderRange } from "../Slider";
import css from "./RangeHistogramSlider.module.css";

// Synthetic order values with two humps: small everyday orders and larger restocks.
const orders = Array.from({ length: 420 }, (_, index) => {
  const wave = (Math.sin(index * 12.9898) * 43758.5453) % 1, other = (Math.sin(index * 78.233) * 12543.123) % 1;
  const spread = (Math.abs(wave) + Math.abs(other)) / 2;
  return Math.round(index % 3 === 0 ? 260 + spread * 230 : 20 + spread * 260);
});

export default function RangeHistogramSliderDemo() {
  const [range, setRange] = useState<SliderRange>([80, 320]);
  const [applied, setApplied] = useState<SliderRange>(range);
  const count = orders.filter(value => value >= applied[0] && value <= applied[1]).length;
  return (
    <div className={css.card}>
      <RangeHistogramSlider label="Order value" data={orders} min={0} max={500} step={5} bins={25} value={range}
        onChange={setRange} onCommit={setApplied} format={value => `$${value}`} thumbLabels={["Lowest order value", "Highest order value"]} />
      <p className={css.note} role="status">{count} of {orders.length} orders match</p>
    </div>
  );
}
