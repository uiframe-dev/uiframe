"use client";

import { useState } from "react";
import { RulerSlider } from "../RulerSlider";
import css from "./RulerSlider.module.css";

export default function RulerSliderDemo() {
  const [height, setHeight] = useState(172);
  const [saved, setSaved] = useState(172);
  return (
    <div className={css.card}>
      <RulerSlider label="Your height" unit="cm" min={120} max={220} value={height} onChange={setHeight} onCommit={setSaved} />
      <p className={css.note}>A standing desk at {Math.round(saved * .61)}&nbsp;cm suits someone {saved}&nbsp;cm tall.</p>
      <RulerSlider label="Parcel weight" unit="kg" max={30} step={0.1} spacing={12} defaultValue={4.6} />
    </div>
  );
}
