"use client";

import { useState } from "react";
import { Calendar, calendarMath, useCalendarToday, type CalendarRange } from "../Calendar";
import css from "./Calendar.module.css";

const long = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" });
const brief = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

export default function CalendarDemo() {
  const today = useCalendarToday();
  const [visit, setVisit] = useState<Date | null>(null);
  const [leave, setLeave] = useState<CalendarRange | null>(null);
  const nights = leave?.end ? Math.round((leave.end.getTime() - leave.start.getTime()) / 864e5) + 1 : 0;
  return (
    <div className={css.grid}>
      <section className={css.card}>
        <Calendar label="Site visit" value={visit} onChange={setVisit} showToday min={today ?? undefined}
          max={today ? calendarMath.addMonths(today, 6) : undefined} disabledDates={day => day.getDay() === 0 || day.getDay() === 6} />
        <p className={css.note}>{visit ? `Site visit on ${long.format(visit)}` : "Visits run on weekdays, up to six months ahead."}</p>
      </section>
      <section className={css.card}>
        <Calendar mode="range" label="Time off" value={leave} onChange={setLeave} weekStartsOn={1} />
        <p className={css.note}>
          {leave?.end ? `${brief.format(leave.start)} to ${brief.format(leave.end)}, ${nights} ${nights === 1 ? "day" : "days"} off`
            : leave ? "Now pick the last day." : "Pick the first and last day of your time off."}
        </p>
      </section>
    </div>
  );
}
