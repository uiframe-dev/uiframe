"use client";

import { useState } from "react";
import { Badge } from "../Badge";
import { Button } from "../Button";
import { DatePicker } from "../DatePicker";
import { Drawer } from "../Drawer";
import { DropdownMenu } from "../DropdownMenu";
import { Field, Textarea } from "../Field";
import { SelectMenu } from "../SelectMenu";
import css from "./Drawer.module.css";

const facts = [["Order", "UF-20418"], ["Placed", "12 March, 09:24"], ["Customer", "Mara Lindqvist"], ["Deliver to", "18 Harbour Row, Unit 4"], ["Total", "€248.60"]];

const stock = [
  { name: "Archive box, A4", place: "Aisle 4, shelf B", left: 128 },
  { name: "Label roll, 62 mm", place: "Aisle 2, shelf A", left: 14 },
  { name: "Padded envelope, C5", place: "Aisle 2, shelf D", left: 460 }
];

/** A drawer that stays inside its own panel. Choosing another row changes the title in place. */
function StockPanel() {
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  return (
    <section ref={setFrame} className={css.frame} aria-labelledby="stock-title">
      <header className={css.bar}><h3 id="stock-title">Stock</h3><span>Opens inside this panel</span></header>
      <ul className={css.stock}>
        {stock.map((item, index) => (
          <li key={item.name}>
            <button type="button" onClick={() => { setAt(index); setOpen(true); }}>
              <span>{item.name}</span><span className={css.count}>{item.left}</span>
            </button>
          </li>
        ))}
      </ul>
      <Drawer
        container={frame} open={open} onOpenChange={setOpen} width={280} title={stock[at].name} description={stock[at].place}
        footer={<Button size="sm" variant="secondary" onClick={() => setAt((at + 1) % stock.length)}>Next item</Button>}
      >
        <p className={css.left}>{stock[at].left} in stock</p>
      </Drawer>
    </section>
  );
}

export default function DrawerDemo() {
  const [status, setStatus] = useState("packing");
  const [saved, setSaved] = useState("packing");
  const [ship, setShip] = useState<Date | null>(null);
  return (
    <div className={css.demo}>
    <div className={css.row}>
      <Drawer
        trigger={<Button variant="secondary">Open order</Button>} title="Order UF-20418" description="3 items, paid by card"
        footer={close => (
          <>
            <Button variant="secondary" onClick={close}>Cancel</Button>
            <Button disabled={status === saved} onClick={() => { setSaved(status); close(); }}>Update order</Button>
          </>
        )}
      >
        <div className={css.stack}>
          <div className={css.head}>
            <Badge tone={saved === "sent" ? "green" : "amber"} dot>{saved === "sent" ? "Sent" : saved === "packing" ? "Packing" : "On hold"}</Badge>
            <DropdownMenu label="More" align="end" items={[{ label: "Print packing slip" }, { label: "Copy order number" }, { label: "Report a problem" }]} />
          </div>
          <dl className={css.facts}>{facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
          <SelectMenu label="Status" value={status} onChange={setStatus}
            options={[{ value: "packing", label: "Packing" }, { value: "sent", label: "Sent" }, { value: "hold", label: "On hold" }]} />
          <DatePicker label="Ship on" value={ship} onChange={setShip} placeholder="First free slot" />
          <Field label="Note to the warehouse" htmlFor="order-note">
            <Textarea id="order-note" rows={3} defaultValue="Leave the invoice out of the box." />
          </Field>
        </div>
      </Drawer>
      <Drawer side="left" width={300} trigger={<Button variant="ghost">From the left</Button>} title="Sections">
        {close => <nav className={css.nav} aria-label="Sections">{["Orders", "Customers", "Stock", "Returns", "Reports"].map(name => <button key={name} type="button" onClick={close}>{name}</button>)}</nav>}
      </Drawer>
      <Drawer side="bottom" trigger={<Button variant="ghost">From the bottom</Button>} title="Shortcuts" description="Drag the header down to close.">
        <dl className={css.facts}><div><dt>Search</dt><dd>/</dd></div><div><dt>New record</dt><dd>N</dd></div><div><dt>Save</dt><dd>⌘ S</dd></div></dl>
      </Drawer>
    </div>
    <StockPanel />
    </div>
  );
}
