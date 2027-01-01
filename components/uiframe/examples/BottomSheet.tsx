"use client";

import { useState } from "react";
import { BottomSheet } from "../BottomSheet";
import { Button } from "../Button";
import css from "./BottomSheet.module.css";

const stops = [
  ["09:10", "Depot, Kestrel Way", "Loaded 14 parcels"], ["09:42", "Orchard Clinic", "Signed by reception"], ["10:05", "12 Mill Lane", "Left with a neighbour"],
  ["10:31", "Fenwick Library", "Signed by J. Osei"], ["11:15", "Harbour Row, Unit 4", "Next stop"], ["11:40", "Calder Street School", "Call on arrival"],
  ["12:20", "7 Rosewood Close", "Side gate"], ["13:05", "Tarn Bakery", "Rear entrance"], ["13:50", "Depot, Kestrel Way", "End of route"]
];

export default function BottomSheetDemo() {
  const [level, setLevel] = useState<number | null>(null);
  return (
    <div className={css.stage}>
      <BottomSheet
        trigger={<Button variant="secondary">Show route</Button>} title="Route 12" description="4 of 9 stops done, on time"
        snapPoints={[.45, .92]} onSnapChange={setLevel} onOpenChange={open => { if (open) setLevel(0); }}
      >
        <ol className={css.stops}>
          {stops.map(([time, place, note], index) => (
            <li key={time} data-done={index < 4 || undefined}>
              <time>{time}</time>
              <span className={css.place}>{place}<small>{note}</small></span>
            </li>
          ))}
        </ol>
      </BottomSheet>
      <BottomSheet trigger={<Button variant="ghost">Share route</Button>} title="Share route" snapPoints="content">
        {close => (
          <div className={css.actions}>
            <Button variant="secondary" onClick={close}>Copy link</Button>
            <Button variant="secondary" onClick={close}>Send to the driver</Button>
            <Button variant="secondary" onClick={close}>Print run sheet</Button>
          </div>
        )}
      </BottomSheet>
      <p className={css.hint}>{level === null ? "" : `The route last rested at ${level === 0 ? "a peek" : "full height"}. `}Drag a sheet by its header, or use the arrow keys on the handle.</p>
    </div>
  );
}
