"use client";

import { useRef, useState } from "react";
import { NotificationCenter, type NotificationCenterItem } from "../NotificationCenter";
import { Button } from "../Button";
import css from "./NotificationCenter.module.css";

const arrivals: Omit<NotificationCenterItem, "id">[] = [
  { group: "Today", title: "Priya Nair shared a view", actor: "Priya Nair", time: "Now", description: "“Renewals in March” is now in your sidebar." },
  { group: "Today", title: "Two records look the same", tone: "info", time: "Now", description: "Alder Dental and Alder Dental Care share a phone number. Merge them or keep both." }
];
const records = [["Harbor Studio", "Renewal, 14 March"], ["Alder Dental", "Waiting for a reply"], ["Pine & Rowe", "Contract sent"]];
const start: NotificationCenterItem[] = [
  { id: "1", group: "Today", title: "Dana Reyes mentioned you", actor: "Dana Reyes", time: "4 min", description: "“Can you check the renewal date before we send this?” on the Harbor Studio record." },
  { id: "2", group: "Today", title: "Customer import finished", tone: "success", time: "26 min", description: "214 records were added and 3 were skipped because their email address was missing." },
  { id: "3", group: "Today", title: "Storage is almost full", tone: "warning", time: "2 h", description: "This workspace has used 92% of its storage. New uploads stop at 100%." },
  { id: "4", group: "Earlier", title: "Omar Lindqvist joined the team", actor: "Omar Lindqvist", time: "Yesterday", read: true, description: "Omar can view and edit customer records." },
  { id: "5", group: "Earlier", title: "Weekly export failed", tone: "danger", time: "Mon", read: true, description: "The destination folder no longer exists. Choose another one to start exports again." }
];

export default function NotificationCenterDemo() {
  const [opened, setOpened] = useState("");
  const [items, setItems] = useState(start);
  const next = useRef(0);
  const arrive = () => {
    const at = next.current++;
    setItems(list => [{ ...arrivals[at % arrivals.length]!, id: `new-${at}` }, ...list]);
  };
  const [state, setState] = useState<"ready" | "loading" | "error">("ready");
  return (
    <div className={css.stage}>
      <div className={css.page}>
      <div className={css.bar}>
        <span className={css.name}>Customers</span>
        <NotificationCenter state={state}
          items={items.map(item => item.id === "1" ? { ...item, action: { label: "Open record", onSelect: () => setOpened("Harbor Studio") } } : item)}
          onRetry={() => { setState("loading"); setTimeout(() => setState("ready"), 900); }}
          onReadChange={(ids, read) => setItems(list => list.map(item => ids.includes(item.id) ? { ...item, read } : item))}
          onDismiss={ids => setItems(list => list.filter(item => !ids.includes(item.id)))} />
      </div>
      <ul className={css.records}>{records.map(([name, note]) => <li key={name} aria-current={opened === name || undefined}><span>{name}</span><span>{note}</span></li>)}</ul>
      </div>
      <div className={css.controls}>
        <Button size="sm" variant="secondary" onClick={() => { setState("ready"); arrive(); }}>New update</Button>
        <Button size="sm" variant="ghost" onClick={() => { setItems(start); setState("ready"); setOpened(""); }}>Reset</Button>
        <Button size="sm" variant="ghost" onClick={() => setState("loading")}>Loading</Button>
        <Button size="sm" variant="ghost" onClick={() => setState("error")}>Failed</Button>
      </div>
    </div>
  );
}
