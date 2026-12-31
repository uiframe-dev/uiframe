"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../Button";
import { TextMorph } from "../TextMorph";
import css from "./TextMorph.module.css";

const publish = ["Publish", "Publishing", "Published"];
const stages = ["Draft saved", "In review", "Review requested", "Ready to send", "Sent"];

export default function TextMorphDemo() {
  const [step, setStep] = useState(0);
  const [following, setFollowing] = useState(false);
  const [stage, setStage] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function advance() {
    if (step === 1) return;
    if (step === 2) { setStep(0); return; }
    setStep(1);
    timer.current = setTimeout(() => setStep(2), 1200);
  }

  return (
    <div className={css.demo}>
      <p className={css.status}><TextMorph announce>{stages[stage]}</TextMorph><span className={css.after}>Proposal 214</span></p>
      <Button variant="secondary" size="sm" onClick={() => setStage((stage + 1) % stages.length)}>Next status</Button>
      <div className={css.row}>
        {/* The label sits in one element, so the button leaves the width to the morph. */}
        <button type="button" className={css.primary} onClick={advance} aria-disabled={step === 1 || undefined}>
          <TextMorph>{publish[step]}</TextMorph>
        </button>
        <button type="button" className={css.quiet} aria-pressed={following} onClick={() => setFollowing(!following)}>
          <TextMorph>{following ? "Following" : "Follow"}</TextMorph>
        </button>
      </div>
    </div>
  );
}
