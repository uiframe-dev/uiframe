"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { SlopeChart } from "../SlopeChart";
import css from "./SlopeChart.module.css";

const channels = [["email", "Email"], ["search", "Search"], ["referral", "Referrals"], ["direct", "Direct"], ["paid", "Paid search"], ["social", "Social"]];
const steps: Record<string, [number, number][]> = {
  trial: [[3.1, 4.6], [3.4, 3.7], [4.2, 4.1], [2.6, 2.9], [2.3, 1.8], [1.4, 1.9]],
  paid: [[1.2, 2.4], [1.6, 1.5], [2.1, 2.2], [1.1, 1.3], [.9, .6], [.5, .8]]
};

export default function SlopeChartDemo() {
  const [step, setStep] = useState("trial");
  return (
    <div className={css.demo}>
      <Segmented label="Conversion step" value={step} onChange={setStep} options={[{ value: "trial", label: "Visit to trial" }, { value: "paid", label: "Visit to paid" }]} />
      <div className={css.card}>
        <SlopeChart
          label="Conversion by channel" startLabel="Before" endLabel="After" highlightKey="email" categoryLabel="Channel"
          formatValue={value => value.toFixed(1) + "%"} formatChange={change => (change > 0 ? "+" : "") + change.toFixed(1).replace("-", "−") + " pts"}
          data={channels.map(([key, label], i) => ({ key, label, start: steps[step][i][0], end: steps[step][i][1] }))}
        />
      </div>
    </div>
  );
}
