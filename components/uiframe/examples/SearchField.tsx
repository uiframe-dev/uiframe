"use client";

import { useEffect, useState } from "react";
import { SearchField } from "../SearchField";
import css from "./SearchField.module.css";

const people = [
  ["Amara Lindqvist", "Billing"], ["Bruno Castellan", "Support"], ["Chiara Novak", "Design"],
  ["Dana Whitlock", "Operations"], ["Emeka Sorensen", "Support"], ["Farah Dellinger", "Billing"]
];

export default function SearchFieldDemo() {
  const [value, setValue] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(value), value ? 350 : 0);
    return () => clearTimeout(timer);
  }, [value]);
  const found = people.filter(person => person.join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className={css.demo}>
      <SearchField label="Search the team" showLabel name="team-search" maxLength={60} placeholder="Name or team" shortcut="/" value={value} onChange={setValue} busy={value !== query} />
      <ul className={css.list}>
        {found.map(([name, team]) => <li key={name}><span>{name}</span><small>{team}</small></li>)}
        {!found.length && <li><small>Nobody matches “{query.trim()}”</small></li>}
      </ul>
      <span className={css.count} role="status">{found.length} of {people.length} people</span>
      <SearchField label="Search the archive" showLabel value="" onChange={() => {}} disabled placeholder="Off on your current plan" />
    </div>
  );
}
