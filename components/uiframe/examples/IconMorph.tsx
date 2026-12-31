"use client";

import { useState } from "react";
import { Button } from "../Button";
import { IconMorph, type IconMorphName } from "../IconMorph";
import css from "./IconMorph.module.css";

const icons: { name: IconMorphName; off: string; on: string }[] = [
  { name: "menu", off: "Open menu", on: "Close menu" },
  { name: "play", off: "Play", on: "Pause" },
  { name: "plus", off: "Add", on: "Added" },
  { name: "copy", off: "Copy", on: "Copied" },
  { name: "theme", off: "Light", on: "Dark" },
  { name: "chevron", off: "Show more", on: "Show less" },
  { name: "bell", off: "Muted", on: "Notifying" },
  { name: "heart", off: "Like", on: "Liked" }
];

export default function IconMorphDemo() {
  const [on, setOn] = useState<IconMorphName[]>(["bell"]);
  const [open, setOpen] = useState(false);
  const toggle = (name: IconMorphName) => setOn(now => now.includes(name) ? now.filter(item => item !== name) : [...now, name]);
  return (
    <div className={css.wrap}>
      <div className={css.grid}>
        {icons.map(({ name, off, on: active }) => {
          const lit = on.includes(name);
          return (
            <button key={name} type="button" className={css.cell} onClick={() => toggle(name)}>
              <IconMorph name={name} active={lit} size={24} />
              <span className={css.label}>{lit ? active : off}</span>
            </button>
          );
        })}
      </div>
      <div className={css.foot}>
        <Button variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
          <IconMorph name="chevron" pointing="right" turn={90} active={open} />
          Archived projects
        </Button>
        <Button variant="secondary" onClick={() => setOn(on.length ? [] : icons.map(item => item.name))}>{on.length ? "Reset all" : "Switch all"}</Button>
      </div>
    </div>
  );
}
