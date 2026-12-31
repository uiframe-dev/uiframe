"use client";

import { useState } from "react";
import { MorphSelect } from "../MorphSelect";
import css from "./MorphSelect.module.css";

const zones = [
  { label: "Europe", options: [
    { value: "europe/lisbon", label: "Lisbon", meta: "UTC+0", keywords: "portugal" },
    { value: "europe/zurich", label: "Zurich", meta: "UTC+1", keywords: "switzerland" },
    { value: "europe/istanbul", label: "Istanbul", meta: "UTC+3", keywords: "turkey türkiye" }
  ] },
  { label: "Americas", options: [
    { value: "america/new_york", label: "New York", meta: "UTC-5", keywords: "eastern" },
    { value: "america/denver", label: "Denver", meta: "UTC-7", keywords: "mountain" },
    { value: "america/sao_paulo", label: "Sao Paulo", meta: "UTC-3", keywords: "brazil" }
  ] },
  { label: "Asia and Pacific", options: [
    { value: "asia/tokyo", label: "Tokyo", meta: "UTC+9", keywords: "japan" },
    { value: "asia/singapore", label: "Singapore", meta: "UTC+8" },
    { value: "australia/sydney", label: "Sydney", meta: "UTC+10", keywords: "australia" }
  ] }
];

export default function MorphSelectDemo() {
  const [status, setStatus] = useState("review");
  const [zone, setZone] = useState("europe/zurich");
  const [owner, setOwner] = useState<string | null>(null);
  return (
    <div className={css.card}>
      <div className={css.row}>
        <span>Status</span>
        <MorphSelect label="Status" hideLabel align="end" panelWidth={220} value={status} onChange={setStatus} items={[
          { value: "draft", label: "Draft", icon: <span className={css.dot} />, meta: "4" },
          { value: "review", label: "In review", icon: <span className={css.dot} data-tone="amber" />, meta: "2" },
          { value: "approved", label: "Approved", icon: <span className={css.dot} data-tone="green" />, meta: "18" },
          { value: "sent", label: "Sent to customer", icon: <span className={css.dot} data-tone="blue" />, meta: "11" },
          { value: "archived", label: "Archived", icon: <span className={css.dot} />, disabled: true }
        ]} />
      </div>
      <MorphSelect block label="Time zone" items={zones} value={zone} onChange={setZone} hint="Reminders are sent at 9:00 in this zone" />
      <MorphSelect block label="Account owner" placeholder="Choose a person" required value={owner} onChange={setOwner}
        error={owner ? undefined : "Every account needs an owner"} items={[
        { value: "dana", label: "Dana Whitfield", meta: "12 accounts" },
        { value: "ilker", label: "Ilker Aydin", meta: "9 accounts" },
        { value: "mina", label: "Mina Park", meta: "15 accounts" }
      ]} />
    </div>
  );
}
