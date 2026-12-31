"use client";

import { useState } from "react";
import { TimePicker } from "../TimePicker";
import css from "./TimePicker.module.css";

const taken = ["10:00", "10:30", "13:00", "15:30"];
/** The end of a half-hour slot, written the way the list writes it. */
function later(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  const end = hour * 60 + minute + 30;
  return `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
}

export default function TimePickerDemo() {
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("17:30");
  const [slot, setSlot] = useState("");
  return (
    <div className={css.card}>
      <div className={css.pair}>
        <TimePicker label="Shift starts" value={start} onChange={setStart} />
        <TimePicker label="Shift ends" value={end} onChange={setEnd} error={end <= start ? "End the shift after it starts" : undefined} />
      </div>
      <TimePicker label="Delivery slot" value={slot} onChange={setSlot} step={30} min="08:00" max="18:00" hours="24h" required
        disabledTimes={time => taken.includes(time)} hint={slot ? `The driver arrives between ${slot} and ${later(slot)}` : "Slots that are taken are crossed out"} />
    </div>
  );
}
