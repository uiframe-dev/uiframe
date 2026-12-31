"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { TextShimmer } from "../TextShimmer";
import css from "./TextShimmer.module.css";

const steps = ["Reading 318 rows", "Matching names", "Checking for duplicates", "Import ready to review"];

export default function TextShimmerDemo() {
  const [step, setStep] = useState(0);
  const done = step === steps.length - 1;
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setStep(step + 1), 2800);
    return () => clearTimeout(timer);
  }, [step, done]);

  return (
    <div className={css.demo}>
      <div className={css.card}>
        <span className={css.icon} data-done={done || undefined}>
          <HugeiconsIcon icon={done ? CheckmarkCircle02Icon : Loading03Icon} size={18} strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <TextShimmer as="p" className={css.line} active={!done} announce>{steps[step]}</TextShimmer>
          <p className={css.file}>customers-march.csv</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setStep(done ? 0 : steps.length - 1)}>
          {done ? "Run again" : "Finish now"}
        </Button>
      </div>
      <TextShimmer as="h3" className={css.large} duration={2.4} active={!done}>{done ? "Your import is ready" : "Preparing your import"}</TextShimmer>
    </div>
  );
}
