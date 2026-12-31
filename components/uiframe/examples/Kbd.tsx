"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Kbd } from "../Kbd";
import css from "./Kbd.module.css";

const shortcuts = [
  { name: "Duplicate row", keys: "mod+shift+d" },
  { name: "Next field", keys: "tab" },
  { name: "Move row up", keys: "alt+up" }
];

export default function KbdDemo() {
  const [saves, setSaves] = useState(0);
  const [down, setDown] = useState(false);
  function save() {
    setSaves(count => count + 1);
    setDown(true);
    window.setTimeout(() => setDown(false), 150);
  }
  return (
    <div className={css.card}>
      <div className={css.hero}>
        <Kbd keys="mod+s" size="lg" listen pressed={down} onTrigger={save} />
        <Button size="sm" variant="secondary" onClick={save}>Save draft</Button>
        <p role="status">{saves ? `Draft saved ${saves === 1 ? "once" : `${saves} times`}` : "Press the keys, or the button"}</p>
      </div>
      <ul className={css.list} role="list">
        {shortcuts.map(item => <li key={item.name}>{item.name}<Kbd keys={item.keys} listen /></li>)}
        <li>On a PC keyboard<Kbd keys="mod+shift+d" platform="pc" /></li>
      </ul>
      <p className={css.note}>Press <Kbd size="sm" keys="mod+enter" /> to send, or <Kbd size="sm">Esc</Kbd> to close without sending.</p>
    </div>
  );
}
