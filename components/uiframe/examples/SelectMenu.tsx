"use client";

import { useState } from "react";
import { SelectMenu } from "../SelectMenu";
import css from "./SelectMenu.module.css";

const dot = (tone: string) => <span className={`${css.dot} ${css[tone]}`} />;
const statuses = [
  { value: "active", label: "Active", icon: dot("green") },
  { value: "trial", label: "Trial", icon: dot("amber") },
  { value: "overdue", label: "Payment overdue", icon: dot("red") },
  { value: "archived", label: "Archived", icon: dot("quiet") }
];
const roles = [
  { value: "viewer", label: "Viewer", description: "Can open records" },
  { value: "editor", label: "Editor", description: "Can open and change records" },
  { value: "admin", label: "Admin", description: "Can also manage people and billing" },
  { value: "owner", label: "Owner", description: "Transferred from workspace settings", disabled: true }
];
const zones = [
  { value: "lis", label: "Lisbon", group: "Europe" }, { value: "ber", label: "Berlin", group: "Europe" },
  { value: "ist", label: "Istanbul", group: "Europe" }, { value: "hel", label: "Helsinki", group: "Europe" },
  { value: "nyc", label: "New York", group: "Americas" }, { value: "chi", label: "Chicago", group: "Americas" },
  { value: "sao", label: "São Paulo", group: "Americas" }, { value: "tok", label: "Tokyo", group: "Asia and Pacific" },
  { value: "sin", label: "Singapore", group: "Asia and Pacific" }, { value: "syd", label: "Sydney", group: "Asia and Pacific" }
];

export default function SelectMenuDemo() {
  const [zone, setZone] = useState("");
  return (
    <div className={css.grid}>
      <SelectMenu label="Status" options={statuses} defaultValue="active" />
      <SelectMenu label="Role" options={roles} defaultValue="editor" hint="Applies the next time they sign in" />
      <SelectMenu label="Time zone" options={zones} value={zone} onChange={setZone} placeholder="Choose a city"
        error={zone ? undefined : "Choose a time zone to schedule reports"} />
      <SelectMenu label="Region" options={["Europe"]} defaultValue="Europe" disabled hint="Set when the workspace was created" />
    </div>
  );
}
