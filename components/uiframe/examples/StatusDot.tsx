"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { StatusDot } from "../StatusDot";
import css from "./StatusDot.module.css";

const choices = [
  { value: "online", label: "Online" }, { value: "busy", label: "Busy" },
  { value: "away", label: "Away" }, { value: "offline", label: "Offline" }
];

export default function StatusDotDemo() {
  const [mine, setMine] = useState("online");
  return (
    <div className={css.card}>
      <div className={css.mine}>
        <p>You appear as <StatusDot status={mine} label={mine === "busy" ? "Busy until 15:00" : undefined} announce /></p>
        <Segmented label="Your status" value={mine} onChange={setMine} options={choices} />
      </div>
      <ul className={css.list} role="list">
        <li>Order intake<StatusDot status="online" label="Working" pulse={false} size="sm" /></li>
        <li>Label printing<StatusDot status="degraded" label="Slower than usual" size="sm" /></li>
        <li>Carrier pickup<StatusDot status="maintenance" label="Planned work" tone="blue" shape="ring" size="sm" /></li>
        <li>Returns scanner<StatusDot status="offline" label="Not connected" size="sm" /></li>
      </ul>
    </div>
  );
}
