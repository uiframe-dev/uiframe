"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { FileEditIcon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { Timeline, type TimelineItem } from "../Timeline";
import css from "./Timeline.module.css";

// A fixed clock keeps the labels the same on every visit.
const now = Date.parse("2026-11-22T14:30:00Z");
const ago = (minutes: number) => now - minutes * 6e4;

const start: TimelineItem[] = [
  { id: "ship", at: ago(6), title: "Order SO-20418 left the warehouse", meta: "2 of 3 parcels", tone: "success" },
  { id: "note", at: ago(48), actor: "Mina Okafor", title: "added a delivery note", detail: "Deliver to the side entrance before seven. Call the bakery if the gate is closed." },
  { id: "card", at: ago(130), title: "Payment was declined", meta: "Card ending 0119", tone: "danger", detail: "The bank refused the charge. The customer was asked for another card, and the order is on hold until then." },
  { id: "stock", at: ago(300), title: "Rye flour 25 kg is running low", meta: "14 bags left", tone: "warning" },
  { id: "edit", at: ago(1290), actor: "Ruben Hale", title: "changed the delivery address", meta: "Order SO-20411", icon: <HugeiconsIcon icon={FileEditIcon} strokeWidth={1.6} aria-hidden />,
    detail: <dl className={css.change}><dt>From</dt><dd>12 Mill Lane</dd><dt>To</dt><dd>4 Harbour Street</dd></dl> },
  { id: "new", at: ago(1420), actor: "Ines Varga", title: "created order SO-20418" }
];
const updates = ["Parcel 1 was delivered", "Parcel 2 was delivered", "Invoice INV-1042 was sent"];

export default function TimelineDemo() {
  const [items, setItems] = useState(start);
  const added = items.length - start.length;
  return (
    <div className={css.demo}>
      <Timeline label="Order activity" items={items} now={now} defaultExpanded={["card"]} maxHeight={420} />
      <div className={css.actions}>
        <Button variant="secondary" size="sm" aria-disabled={added === updates.length || undefined}
          onClick={() => added < updates.length && setItems([...items, { id: `extra${added}`, at: now + added, title: updates[added], tone: "success" }])}>Add an update</Button>
        <Button variant="ghost" size="sm" aria-disabled={!added || undefined} onClick={() => setItems(start)}>Reset</Button>
      </div>
    </div>
  );
}
