"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { MetricCard } from "../MetricCard";
import css from "./MetricCard.module.css";

export default function MetricCardDemo() {
  const [range, setRange] = useState("month");
  const month = range === "month";
  const context = month ? "vs previous 30 days" : "vs previous 7 days";
  return (
    <div className={css.demo}>
      <div className={css.grid}>
        <MetricCard label="Revenue" value={month ? 48250 : 11840} format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
          delta={{ value: month ? "12.4%" : "3.1%", direction: "up" }} context={context}
          trend={month ? [31, 34, 33, 38, 37, 42, 41, 46, 48] : [9, 11, 10, 12, 11, 11.5, 11.8]} />
        <MetricCard label="Refund rate" value={month ? 2.8 : 3.4} suffix="%" better="down"
          delta={{ value: month ? "0.6 pts" : "0.3 pts", direction: month ? "down" : "up" }} context={context}
          trend={month ? [3.9, 3.6, 3.7, 3.2, 3.1, 2.9, 2.8] : [2.9, 3, 2.8, 3.1, 3.2, 3.4]} />
        <MetricCard label="Open orders" value={month ? 126 : 119} delta={{ value: "0", direction: "flat" }} context={context} />
        <MetricCard label="New customers" value={0} loading />
      </div>
      <div className={css.period}>
        <Segmented label="Period" value={range} onChange={setRange} options={[{ value: "month", label: "30 days" }, { value: "week", label: "7 days" }]} />
      </div>
    </div>
  );
}
