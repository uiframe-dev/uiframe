"use client";

import { useEffect, useRef, useState } from "react";
import { AnnouncementBar } from "../AnnouncementBar";
import { Button } from "../Button";
import css from "./AnnouncementBar.module.css";

export default function AnnouncementBarDemo() {
  const [open, setOpen] = useState(true);
  const bar = useRef<HTMLElement>(null), back = useRef(false);
  // The button that brings the bar back leaves with that press, so focus moves into the bar.
  useEffect(() => { if (open && back.current) { back.current = false; bar.current?.querySelector("button")?.focus({ preventScroll: true }); } }, [open]);
  const [end, setEnd] = useState(NaN);
  useEffect(() => setEnd(Date.now() + 2 * 864e5 + 5 * 36e5), []);
  return (
    <div className={css.demo}>
      <div className={css.page}>
        <AnnouncementBar ref={bar} tone="accent" open={open} onOpenChange={setOpen} messages={[
          { id: "sale", message: "Annual plans are 20% off.", countdown: { to: end, label: "Ends in" }, action: { label: "See plans", onPress: () => {} } },
          { id: "views", message: "Saved views now work across your whole team.", action: { label: "Read more", onPress: () => {} } },
          { id: "hours", message: "Support is closed on Monday." }
        ]} />
        <div className={css.body}>
          {open ? "The page moves up when the bar is dismissed." : <Button size="sm" variant="secondary" onClick={() => { back.current = true; setOpen(true); }}>Show the bar again</Button>}
        </div>
      </div>
      <div className={css.page}>
        <AnnouncementBar label="Maintenance" dismissible={false}
          messages={[{ id: "maintenance", message: "Planned maintenance on Sunday, 02:00 to 03:00 UTC." }]} />
        <div className={css.body}>A single notice that stays.</div>
      </div>
    </div>
  );
}
