"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Rotate01Icon, SquareRoundCornerIcon } from "@hugeicons/core-free-icons";
import { ScrubInput } from "../ScrubInput";
import { glyph } from "../core";
import css from "./ScrubInput.module.css";

export default function ScrubInputDemo() {
  const [width, setWidth] = useState(120);
  const [height, setHeight] = useState(72);
  const [turn, setTurn] = useState(12);
  const [corner, setCorner] = useState(14);
  const [opacity, setOpacity] = useState(80);
  return (
    <div className={css.panel}>
      <div className={css.stage}>
        <div className={css.shape} style={{ width, height, borderRadius: corner, rotate: `${turn}deg`, opacity: opacity / 100 }} />
      </div>
      <div className={css.grid}>
        <ScrubInput label="W" value={width} onChange={setWidth} min={8} max={240} unit="px" resetValue={120} />
        <ScrubInput label="H" value={height} onChange={setHeight} min={8} max={120} unit="px" resetValue={72} />
        <ScrubInput label="Rotation" icon={<HugeiconsIcon icon={Rotate01Icon} {...glyph} />} value={turn} onChange={setTurn}
          min={0} max={360} wrap unit="°" track={false} resetValue={0} />
        <ScrubInput label="Corner radius" icon={<HugeiconsIcon icon={SquareRoundCornerIcon} {...glyph} />} value={corner}
          onChange={setCorner} min={0} max={60} unit="px" />
        <ScrubInput label="Gap" defaultValue={16} min={0} units={["px", "%", "em"]} />
        <ScrubInput label="Opacity" value={opacity} onChange={setOpacity} min={0} max={100} unit="%" />
        <ScrubInput label="X" size="sm" defaultValue={24} />
        <ScrubInput label="Y" size="sm" defaultValue={0} disabled />
      </div>
      <p className={css.note}>Drag a label, hold Shift for bigger steps or Alt for finer ones, or type a sum such as 240/3.</p>
    </div>
  );
}
