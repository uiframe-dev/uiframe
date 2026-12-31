# Calendar

An always-visible month grid for picking a day or a range, with blocked days, limits and full keyboard travel.

- Name: `calendar`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 6, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add calendar
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/calendar.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Calendar } from "@/components/uiframe/Calendar";
```

## Props

```ts
type CalendarProps = CalendarSingleProps | CalendarRangeProps;

type CalendarSingleProps = CalendarShared & {
  mode?: "single";
  value?: Date | null;
  defaultValue?: Date | null;
  onChange?: (day: Date) => void;
};

type CalendarShared = {
  /** Visible month (the first one when several are shown). Leave out to let the calendar own it. */
  month?: Date;
  defaultMonth?: Date;
  onMonthChange?: (month: Date) => void;
  /** First and last selectable days. */
  min?: Date;
  max?: Date;
  /** Return true to block a day. */
  disabledDates?: (day: Date) => boolean;
  disabled?: boolean;
  locale?: string;
  /** 0 is Sunday, 1 is Monday. */
  weekStartsOn?: CalendarWeekday;
  /** Months shown side by side. */
  months?: 1 | 2;
  /** Adds a button that brings back the current month. */
  showToday?: boolean;
  /** Marks the current day with data-autofocus, for a layer that moves focus into the calendar. */
  autoFocus?: boolean;
  /** Accessible name of the whole calendar. */
  label?: string;
  className?: string;
};

type CalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

type CalendarRangeProps = CalendarShared & {
  mode: "range";
  value?: CalendarRange | null;
  defaultValue?: CalendarRange | null;
  onChange?: (range: CalendarRange) => void;
  /** Lets a range run over blocked days, as long as both ends are open. By default it stops before them. */
  spanBlocked?: boolean;
};

type CalendarRange = { start: Date; end: Date | null };
```

## Example

Runs as it is after `add calendar --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Calendar, calendarMath, useCalendarToday, type CalendarRange } from "@/components/uiframe/Calendar";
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
```
