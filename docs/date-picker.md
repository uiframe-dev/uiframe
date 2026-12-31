# Date picker

A form field that opens a calendar and shows the chosen day in the reader's own date format.

- Name: `date-picker`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 13, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add date-picker
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/date-picker.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { DatePicker } from "@/components/uiframe/DatePicker";
```

## Props

```ts
type DatePickerProps = {
  /** Leave out inside a Field: its label, message and invalid state are used. */
  label?: string;
  value?: Date | null;
  defaultValue?: Date | null;
  /** Receives null when the date is cleared. */
  onChange?: (day: Date | null) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  min?: Date;
  max?: Date;
  disabledDates?: (day: Date) => boolean;
  locale?: string;
  weekStartsOn?: CalendarWeekday;
  format?: Intl.DateTimeFormatOptions;
  showToday?: boolean;
  /** Offers a Clear action under the calendar. Default true, off for required fields. */
  clearable?: boolean;
  required?: boolean;
  disabled?: boolean;
  /** Submits the day with a form as YYYY-MM-DD. */
  name?: string;
  id?: string;
  className?: string;
};

type CalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
```

## Example

Runs as it is after `add date-picker --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { calendarMath, useCalendarToday } from "@/components/uiframe/Calendar";
import { DatePicker } from "@/components/uiframe/DatePicker";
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
```
