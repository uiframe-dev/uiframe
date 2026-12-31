"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { ImageCompare } from "../ImageCompare";
import css from "./ImageCompare.module.css";

export default function ImageCompareDemo() {
  const [direction, setDirection] = useState<"horizontal" | "vertical">("horizontal");
  return (
    <div className={css.demo}>
      <ImageCompare before={<img src="https://uiframe.dev/photos/scenes/harbour-day.webp" alt="The harbour by day" draggable={false} />}
        after={<img src="https://uiframe.dev/photos/scenes/harbour-evening.webp" alt="The harbour in the evening, with lit windows" draggable={false} />} labels={["Day", "Evening"]} label="Compare day and evening" orientation={direction} />
      <div className={css.choice}>
        <Segmented label="Divider direction" value={direction} onChange={value => setDirection(value as typeof direction)}
          options={[{ value: "horizontal", label: "Side by side" }, { value: "vertical", label: "Top and bottom" }]} />
      </div>
    </div>
  );
}
