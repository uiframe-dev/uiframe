"use client";

import { useState } from "react";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { glyph } from "../core";
import { Slider, type SliderRange } from "../Slider";
import css from "./Slider.module.css";

export default function SliderDemo() {
  const [discount, setDiscount] = useState(15);
  const [amount, setAmount] = useState<SliderRange>([250, 1200]);
  const [saved, setSaved] = useState(15);
  return (
    <div className={css.card}>
      <Slider label="Discount" value={discount} onChange={setDiscount} onCommit={setSaved} max={40} step={5} format={value => `${value}%`}
        marks={[{ value: 0, label: "None" }, 10, { value: 20, label: "20%" }, 30, { value: 40, label: "40%" }]} />
      <p className={css.note}>Quotes now use {saved}%. The value is saved when you let go.</p>
      <Slider range label="Order value" value={amount} onChange={setAmount} max={2000} step={50} minGap={2}
        format={value => `$${value.toLocaleString("en-US")}`} thumbLabels={["Lowest order value", "Highest order value"]} />
      <Slider label="Screen brightness" defaultValue={70} format={value => `${value}%`}
        leading={<HugeiconsIcon icon={Moon02Icon} {...glyph} />} trailing={<HugeiconsIcon icon={Sun03Icon} {...glyph} />} />
      <Slider label="Seats in this plan" defaultValue={25} max={50} disabled />
    </div>
  );
}
