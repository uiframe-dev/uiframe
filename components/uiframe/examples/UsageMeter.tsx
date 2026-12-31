"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { UsageMeter } from "../UsageMeter";
import css from "./UsageMeter.module.css";

const months: Record<string, [number, number, number]> = { june: [14.2, 8.6, 4.1], july: [21.4, 17.2, 8.1], august: [26.8, 21.5, 9.3] };

export default function UsageMeterDemo() {
  const [month, setMonth] = useState("june");
  const [files, media, backups] = months[month];
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <UsageMeter label="Workspace storage" unit="GB" limit={50} segments={[
          { id: "files", label: "Files", value: files },
          { id: "media", label: "Media", value: media },
          { id: "backups", label: "Backups", value: backups }
        ]} />
      </div>
      <Segmented label="Month" value={month} onChange={setMonth}
        options={[{ value: "june", label: "June" }, { value: "july", label: "July" }, { value: "august", label: "August" }]} />
    </div>
  );
}
