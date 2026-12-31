"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CircleIcon, Location01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Facets, type Chip, type FacetField } from "../Facets";
import { SearchField } from "../SearchField";
import { glyph } from "../core";
import css from "./Facets.module.css";

const tickets = [
  { title: "Invoice shows the old address", status: "Open", owner: "Dana", region: "North" },
  { title: "Export stops at row 500", status: "Open", owner: "Emeka", region: "South" },
  { title: "Change the billing contact", status: "Waiting", owner: "Dana", region: "South" },
  { title: "Second login for the warehouse", status: "Closed", owner: "Farah", region: "North" },
  { title: "Refund for a duplicate order", status: "Waiting", owner: "Farah", region: "East" }
];
type Key = "status" | "owner" | "region";
const values = (key: Key) => [...new Set(tickets.map(ticket => ticket[key]))]
  .map(value => ({ value, hint: tickets.filter(ticket => ticket[key] === value).length }));
const fields: FacetField[] = [
  { id: "status", label: "Status", icon: <HugeiconsIcon icon={CircleIcon} {...glyph} />, options: values("status") },
  { id: "owner", label: "Owner", icon: <HugeiconsIcon icon={UserIcon} {...glyph} />, options: values("owner") },
  { id: "region", label: "Region", icon: <HugeiconsIcon icon={Location01Icon} {...glyph} />, options: values("region") }
];

export default function FacetsDemo() {
  const [filters, setFilters] = useState<Chip[]>([
    { id: "status", label: "Status", value: "Open" }, { id: "owner", label: "Owner", value: "Dana" }
  ]);
  const [search, setSearch] = useState("");
  const shown = tickets.filter(ticket => ticket.title.toLowerCase().includes(search.trim().toLowerCase()) && filters.every(filter => ticket[filter.id as Key] === filter.value));

  return (
    <div className={css.demo}>
      <Facets filters={filters} onRemove={id => setFilters(filters.filter(filter => filter.id !== id))} onClearAll={() => setFilters([])}
        addFilter={{ fields, onAdd: chip => setFilters([...filters.filter(filter => filter.id !== chip.id), chip]) }}
        leading={<SearchField label="Search tickets" placeholder="Search tickets" value={search} onChange={setSearch} />} />
      <ul className={css.list}>
        {shown.map(ticket => <li key={ticket.title}><span>{ticket.title}</span><small>{ticket.status}, {ticket.owner}, {ticket.region}</small></li>)}
        {!shown.length && <li><small>No tickets match. Change the search or remove a filter.</small></li>}
      </ul>
    </div>
  );
}
