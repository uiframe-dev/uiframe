"use client";

import { useState } from "react";
import { useCalendarToday } from "../Calendar";
import { DateRangePicker, type DateRangePickerValue } from "../DateRangePicker";
import css from "./DateRangePicker.module.css";

const day = new Intl.DateTimeFormat("en-US", { dateStyle: "long" });

export default function DateRangePickerDemo() {
  const today = useCalendarToday();
  const [period, setPeriod] = useState<DateRangePickerValue | null>(null);
  return (
    <div className={css.card}>
      <DateRangePicker label="Report period" value={period} onChange={setPeriod} max={today ?? undefined} weekStartsOn={1}
        hint={period ? `Orders from ${day.format(period.start)} to ${day.format(period.end)}` : "Pick a shortcut or two days"} />
      <DateRangePicker label="Warehouse closure" presets={[]} months={1} placeholder="No closure planned" min={today ?? undefined}
        hint="Orders placed on these days ship on the next open day" />
    </div>
  );
}
