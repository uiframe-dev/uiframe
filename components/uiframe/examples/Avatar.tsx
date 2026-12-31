"use client";

import { useState } from "react";
import { Avatar, type AvatarStatus } from "../Avatar";
import { Segmented } from "../Field";
import css from "./Avatar.module.css";

// The faces are generated: none of these people exist.
const photo = (number: string) => `https://uiframe.dev/photos/people/${number}-160.webp`;

export default function AvatarDemo() {
  const [status, setStatus] = useState("online");
  return (
    <div className={css.card}>
      <section className={css.row} aria-label="Sizes">
        <Avatar name="Nora Lind" size="sm" tone="blue" />
        <Avatar name="Nora Lind" tone="blue" />
        <Avatar name="Nora Lind" size="lg" tone="blue" />
        <Avatar name="Nora Lind" size="xl" src={photo("09")} status={status === "none" ? undefined : status as AvatarStatus} />
      </section>
      <Segmented label="Presence" value={status} onChange={setStatus}
        options={[{ value: "online", label: "Online" }, { value: "away", label: "Away" }, { value: "busy", label: "Busy" }, { value: "none", label: "None" }]} />
      <ul className={css.people} role="list">
        <li><Avatar decorative name="Tomas Vero" src={photo("06")} status="online" /><span>Tomas Vero<small>Online</small></span></li>
        <li><Avatar decorative name="Aylin Duran" tone="amber" status="away" /><span>Aylin Duran<small>Away</small></span></li>
        <li><Avatar decorative name="Peter Okafor" tone="red" status="busy" /><span>Peter Okafor<small>Busy</small></span></li>
        <li><Avatar decorative name="Ida Holm" status="offline" /><span>Ida Holm<small>Offline</small></span></li>
        <li><Avatar decorative name="Warehouse North" shape="square" /><span>Warehouse North<small>Team account</small></span></li>
        <li><Avatar decorative /><span>Unassigned<small>No name yet</small></span></li>
      </ul>
    </div>
  );
}
