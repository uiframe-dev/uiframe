# Time picker

A field for a time of day at a fixed interval, with typing, opening hours and taken slots.

- Name: `time-picker`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add time-picker
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/time-picker.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { TimePicker } from "@/components/uiframe/TimePicker";
```

## Props

```ts
type TimePickerProps = {
  label: string;
  /** 24-hour "HH:mm". An empty string means no time. */
  value?: string;
  defaultValue?: string;
  onChange?: (time: string) => void;
  hint?: string;
  error?: string;
  placeholder?: string;
  /** Minutes between two options. */
  step?: 5 | 10 | 15 | 20 | 30 | 60;
  /** Earliest and latest time offered, "HH:mm". */
  min?: string;
  max?: string;
  /** Return true to block a time, such as a taken slot. */
  disabledTimes?: (time: string) => boolean;
  /** How times are written. The value is always 24-hour. */
  hours?: "12h" | "24h";
  required?: boolean;
  disabled?: boolean;
  name?: string;
  id?: string;
  className?: string;
};
```

## Example

Runs as it is after `add time-picker --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { TimePicker } from "@/components/uiframe/TimePicker";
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
```
