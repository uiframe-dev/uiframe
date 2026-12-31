"use client";

import { useEffect, useState } from "react";
import { calendarMath, useCalendarToday } from "../Calendar";
import { DatePicker } from "../DatePicker";
import css from "./DatePicker.module.css";

export default function DatePickerDemo() {
  const today = useCalendarToday();
  const [start, setStart] = useState<Date | null>(null);
  const [due, setDue] = useState<Date | null>(null);
  const [call, setCall] = useState<Date | null>(null);
  const late = !!start && !!due && due < start;
  // Today is only known in the browser, so the planned call is filled in once it is.
  useEffect(() => { if (today) setCall(calendarMath.addDays(today, 7)); }, [today]);
  return (
    <div className={css.card}>
      <div className={css.pair}>
        <DatePicker label="Contract start" value={start} onChange={setStart} min={today ?? undefined} showToday required
          disabledDates={day => day.getDay() === 0 || day.getDay() === 6} hint="Weekdays only" />
        <DatePicker label="First invoice due" value={due} onChange={setDue}
          error={late ? "Choose a day after the contract starts" : undefined} hint="Leave empty to bill on start" />
      </div>
      <div className={css.pair}>
        <DatePicker label="Follow-up call" locale="en-GB" weekStartsOn={1} format={{ weekday: "short", day: "numeric", month: "long" }}
          value={call} onChange={setCall} placeholder="No call planned" />
        <DatePicker label="Signed on" defaultValue={new Date(2026, 2, 12)} disabled hint="Set when the contract was signed" />
      </div>
    </div>
  );
}
