"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Field, Select, TextInput } from "../Field";
import { Popover } from "../Popover";
import css from "./Popover.module.css";

const all = ["Name", "Email", "Plan", "Owner", "Last seen"];

export default function PopoverDemo() {
  const [columns, setColumns] = useState(["Name", "Email", "Plan"]);
  const [range, setRange] = useState("30");
  return (
    <div className={css.row}>
      <Popover trigger={<Button variant="secondary">Columns ({columns.length})</Button>} title="Visible columns">
        <div className={css.list}>
          {all.map(name => (
            <label key={name}>
              <input
                type="checkbox" checked={columns.includes(name)} disabled={name === "Name"}
                onChange={event => setColumns(event.target.checked ? [...columns, name] : columns.filter(other => other !== name))}
              />
              {name}
            </label>
          ))}
        </div>
      </Popover>
      <Popover
        trigger={<Button variant="secondary">Filter activity</Button>} align="center"
        title="Filter activity" description="Applies to this view only."
      >
        {close => (
          <form className={css.form} onSubmit={event => { event.preventDefault(); close(); }}>
            <Field label="Period" htmlFor="pop-range">
              <Select id="pop-range" value={range} onChange={event => setRange(event.target.value)} options={[{ value: "7", label: "Last 7 days" }, { value: "30", label: "Last 30 days" }, { value: "90", label: "Last 90 days" }]} />
            </Field>
            <Field label="Person" htmlFor="pop-person"><TextInput id="pop-person" placeholder="Anyone" /></Field>
            <div className={css.end}>
              <Button size="sm" variant="ghost" onClick={close}>Cancel</Button>
              <Button size="sm" type="submit">Apply</Button>
            </div>
          </form>
        )}
      </Popover>
      <Popover trigger={<Button variant="ghost">What is a seat?</Button>} side="top" align="end" label="What is a seat">
        A seat is one person who can edit. Viewers are free and do not count.
      </Popover>
    </div>
  );
}
