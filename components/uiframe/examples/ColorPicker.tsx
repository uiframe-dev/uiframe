"use client";

import { useState, type CSSProperties } from "react";
import { ColorPicker } from "../ColorPicker";
import css from "./ColorPicker.module.css";

export default function ColorPickerDemo() {
  const [text, setText] = useState("#1F5FD6");
  const [sheet, setSheet] = useState("#F4F7FD");
  return (
    <div className={css.card}>
      <div className={css.preview} style={{ "--tone": text, "--sheet": sheet } as CSSProperties}>
        <strong>Invoice 2048</strong>
        <span>Thank you for your order. Payment is due in 30 days.</span>
      </div>
      <div className={css.pair}>
        <ColorPicker label="Text" value={text} onChange={setText} against={sheet}
          defaultSwatches={["#1F5FD6", "#17171A", "#0F766E", "#B4232C"]} />
        <ColorPicker label="Paper" value={sheet} onChange={setSheet} alpha={false} defaultFormat="oklch"
          defaultSwatches={["#FFFFFF", "#F4F7FD", "#FBF7EF"]} />
      </div>
    </div>
  );
}
