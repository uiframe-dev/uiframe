"use client";

import { useState } from "react";
import { VolumeHighIcon, VolumeLowIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { glyph } from "../core";
import { ElasticSlider } from "../ElasticSlider";
import css from "./ElasticSlider.module.css";

export default function ElasticSliderDemo() {
  const [volume, setVolume] = useState(60);
  const [speed, setSpeed] = useState(1);
  return (
    <div className={css.card}>
      <ElasticSlider label="Call volume" value={volume} onChange={setVolume} format={value => `${value}%`}
        leading={<HugeiconsIcon icon={VolumeLowIcon} {...glyph} />} trailing={<HugeiconsIcon icon={VolumeHighIcon} {...glyph} />} />
      <ElasticSlider label="Playback speed" value={speed} onChange={setSpeed} min={0.5} max={2} step={0.05} format={value => `${value.toFixed(2)}x`}
        marks={[{ value: 0.5, label: "0.5x" }, { value: 1, label: "Normal" }, { value: 1.5, label: "1.5x" }, { value: 2, label: "2x" }]} />
      <ElasticSlider label="Microphone gain" defaultValue={30} disabled />
    </div>
  );
}
