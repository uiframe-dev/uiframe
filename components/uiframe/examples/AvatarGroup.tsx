"use client";

import { useState } from "react";
import { AvatarGroup, type AvatarGroupMember } from "../AvatarGroup";
import { Button } from "../Button";
import css from "./AvatarGroup.module.css";

const everyone: AvatarGroupMember[] = [
  { name: "Nora Lind", tone: "blue", status: "online" },
  { name: "Tomas Vero", tone: "green", status: "online" },
  { name: "Aylin Duran", tone: "amber", status: "away" },
  { name: "Peter Okafor", tone: "red" },
  { name: "Ida Holm" },
  { name: "Marek Sil", tone: "blue", status: "offline" },
  { name: "Lena Brandt", tone: "green" },
  { name: "Joel Amari", tone: "amber" }
];

export default function AvatarGroupDemo() {
  const [count, setCount] = useState(7);
  return (
    <div className={css.card}>
      <div className={css.row}>
        <div className={css.text}><p>Spring price list</p><small>{count} {count === 1 ? "editor" : "editors"}</small></div>
        <AvatarGroup members={everyone.slice(0, count)} label="Editors" />
      </div>
      <div className={css.row}>
        <div className={css.text}><p>Returns policy</p><small>3 reviewers</small></div>
        <AvatarGroup members={everyone.slice(2, 5)} size="sm" label="Reviewers" />
      </div>
      <div className={css.row}>
        <div className={css.text}><p>Night shift</p><small>8 people</small></div>
        <AvatarGroup members={everyone} max={3} size="lg" label="Night shift" />
      </div>
      <div className={css.actions}>
        <Button variant="secondary" size="sm" aria-disabled={count === 1 || undefined} onClick={() => setCount(Math.max(1, count - 1))}>Remove editor</Button>
        <Button variant="secondary" size="sm" aria-disabled={count === everyone.length || undefined} onClick={() => setCount(Math.min(everyone.length, count + 1))}>Add editor</Button>
      </div>
    </div>
  );
}
