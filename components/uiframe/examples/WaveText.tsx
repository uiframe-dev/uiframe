"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../Button";
import { Segmented } from "../Field";
import { WaveText, type WaveTextHandle, type WaveTextVariant } from "../WaveText";
import css from "./WaveText.module.css";

const variants = [{ value: "wave", label: "Wave" }, { value: "bounce", label: "Bounce" }, { value: "scatter", label: "Scatter" }];

export default function WaveTextDemo() {
  const [variant, setVariant] = useState("wave");
  const [picked, setPicked] = useState(false);
  const [sent, setSent] = useState(0);
  const title = useRef<WaveTextHandle>(null);
  const reply = useRef<WaveTextHandle>(null);
  // Waves start once the new text or movement is on screen.
  useEffect(() => { if (sent) reply.current?.play(); }, [sent]);
  useEffect(() => { if (picked) title.current?.play(); }, [variant, picked]);
  return (
    <div className={css.demo}>
      <Segmented label="Movement" value={variant} onChange={next => { setVariant(next); setPicked(true); }} options={variants} />
      <WaveText ref={title} as="h3" className={css.title} variant={variant as WaveTextVariant} text="Make a small splash" />
      <p className={css.hint}>Hover or drag along the words.</p>
      <div className={css.row}>
        <Button variant="secondary" onClick={() => setSent(sent % 12 + 1)}>Send thanks</Button>
        <WaveText ref={reply} trigger="manual" variant="bounce" tint="var(--uf-green)" className={css.reply}
          text={`Thanks sent to ${sent} of 12`} />
      </div>
    </div>
  );
}
