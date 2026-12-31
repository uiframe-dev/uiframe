"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Stepper } from "../Stepper";
import css from "./Stepper.module.css";

const steps = [
  { id: "file", label: "Upload", description: "customers.csv" },
  { id: "match", label: "Match columns", description: "8 of 8 matched" },
  { id: "review", label: "Review", description: "Check new records" },
  { id: "done", label: "Import", description: "Adds 412 rows" }
];

export default function StepperDemo() {
  const [step, setStep] = useState(2);
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <Stepper label="Import progress" steps={steps} current={step} onSelect={setStep} completeLabel="Import complete" />
        <div className={css.row}>
          <Button variant="secondary" size="sm" aria-disabled={step === 0 || undefined} onClick={() => setStep(Math.max(0, step - 1))}>Back</Button>
          <Button size="sm" onClick={() => setStep(step === 4 ? 0 : step + 1)}>{step === 4 ? "Start over" : step === 3 ? "Import" : "Continue"}</Button>
        </div>
      </div>
      <div className={css.card}>
        <Stepper orientation="vertical" label="Order status" current={2} steps={[
          { id: "paid", label: "Payment received", description: "2 June, 09:14" },
          { id: "packed", label: "Packed", description: "2 June, 15:40" },
          { id: "sent", label: "Out for delivery", error: "The address has no house number." },
          { id: "home", label: "Delivered" }
        ]} />
      </div>
    </div>
  );
}
