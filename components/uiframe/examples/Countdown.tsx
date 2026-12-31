"use client";

import { useEffect, useState } from "react";
import { Button } from "../Button";
import { Countdown } from "../Countdown";
import css from "./Countdown.module.css";

export default function CountdownDemo() {
  const [start, setStart] = useState<number | null>(null);
  const [short, setShort] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { const now = Date.now(); setStart(now); setShort(now + 90_000); }, []);
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <p className={css.title}>Summer workshop starts in</p>
        <Countdown target={start === null ? NaN : start + 12 * 864e5 + 7 * 36e5 + 42 * 6e4} label="Summer workshop starts in" />
      </div>
      <div className={css.row}>
        <span>{open ? "Booking is" : "Booking opens in"}</span>
        <Countdown size="compact" target={short ?? NaN} units={["minutes", "seconds"]} label={open ? "Booking" : "Booking opens in"} completeLabel="Open now" onComplete={() => setOpen(true)} />
        <Button size="sm" variant="secondary" onClick={() => { setOpen(false); setShort(Date.now() + 5000); }}>Skip to 5 seconds</Button>
      </div>
    </div>
  );
}
