# Date range picker

Picks a start and end date together, with shortcuts for common periods and a draft that only counts once applied.

- Name: `date-range-picker`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 15, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add date-range-picker
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/date-range-picker.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { DateRangePicker } from "@/components/uiframe/DateRangePicker";
```

## Props

```ts
type DateRangePickerProps = {
  /** Leave out inside a Field: its label, message and invalid state are used. */
  label?: string;
  value?: DateRangePickerValue | null;
  defaultValue?: DateRangePickerValue | null;
  /** Called on Apply. Picking days only changes a draft. */
  onChange?: (range: DateRangePickerValue) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  /** Shortcuts beside the calendar. Pass an empty array for none. */
  presets?: readonly DateRangePickerPreset[];
  min?: Date;
  max?: Date;
  /** Return true to block a day. A range never runs over a blocked day unless `spanBlocked` is set. */
  disabledDates?: (day: Date) => boolean;
  /** Lets a range run over blocked days, as long as both ends are open. */
  spanBlocked?: boolean;
  locale?: string;
  weekStartsOn?: CalendarWeekday;
  /** "auto" shows two months when the window has room for them. */
  months?: "auto" | 1 | 2;
  required?: boolean;
  disabled?: boolean;
  /** Submits `${name}-start` and `${name}-end` with a form as YYYY-MM-DD. */
  name?: string;
  id?: string;
  className?: string;
};

type DateRangePickerValue = { start: Date; end: Date };

type DateRangePickerPreset = { label: string; range: (today: Date) => DateRangePickerValue };

type CalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
```

## Example

Runs as it is after `add date-range-picker --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { useCalendarToday } from "@/components/uiframe/Calendar";
import { DateRangePicker, type DateRangePickerValue } from "@/components/uiframe/DateRangePicker";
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
```
