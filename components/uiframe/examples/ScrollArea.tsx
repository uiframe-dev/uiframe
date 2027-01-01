"use client";

import { ScrollArea } from "../ScrollArea";
import css from "./ScrollArea.module.css";

const people = ["Mara Lindqvist", "Tomas Reed", "Ines Varga"];
const verbs = ["updated the delivery address", "added a note", "changed the status to Packing", "attached a signed form", "merged a duplicate contact"];
const events = Array.from({ length: 16 }, (_, index) => ({ who: people[index % 3], what: verbs[index % 5], when: `${17 - Math.floor(index / 2)}:${index % 2 ? "05" : "40"}` }));
const views = [["All customers", 428], ["Renewing soon", 36], ["No contact in 90\u00a0days", 17], ["New this month", 22], ["Missing email", 9], ["Archived", 140]] as const;

export default function ScrollAreaDemo() {
  return (
    <div className={css.stage}>
      <div className={css.card}>
        <h3>Activity</h3>
        <ScrollArea className={css.area} maxHeight={240} label="Activity">
          <ul className={css.list}>{events.map((event, index) => <li key={index}><span><b>{event.who}</b> {event.what}</span><time>{event.when}</time></li>)}</ul>
        </ScrollArea>
      </div>
      <ScrollArea orientation="horizontal" snap="x proximity" label="Saved views">
        <ul className={css.strip}>{views.map(([name, count]) => <li key={name}><span>{name}</span><span className={css.count}>{count}</span></li>)}</ul>
      </ScrollArea>
    </div>
  );
}
