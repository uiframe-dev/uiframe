"use client";

import { useState } from "react";
import { ShortcutRecorder, ShortcutRecorderList, type ShortcutRecorderBinding } from "../ShortcutRecorder";
import css from "./ShortcutRecorder.module.css";

const fixed = [
  { label: "Next record", shortcut: "alt+down" }, { label: "Previous record", shortcut: "alt+up" }, { label: "Close panel", shortcut: "esc" }
];
const defaults: Record<string, string> = { "Open search": "mod+k", "New record": "mod+shift+e", "Save changes": "mod+s" };

export default function ShortcutRecorderDemo() {
  const [keys, setKeys] = useState<Record<string, string | null>>({ ...defaults, "New record": null });
  const all: ShortcutRecorderBinding[] = Object.entries(keys).flatMap(([label, shortcut]) => shortcut ? [{ label, shortcut }] : []);
  return (
    <div className={css.stage}>
      <div className={css.fields}>
        {Object.keys(defaults).map(label => (
          <ShortcutRecorder key={label} label={label} value={keys[label]} resetValue={defaults[label]}
            bindings={[...all, ...fixed].filter(item => item.label !== label)}
            hint={label === "New record" ? "Try a combination that is taken" : undefined}
            onChange={(next, { replaced }) => setKeys(old => ({ ...old, ...(replaced && replaced.label in old ? { [replaced.label]: null } : {}), [label]: next }))} />
        ))}
        <ShortcutRecorder label="Lock workspace" defaultValue="mod+ctrl+q" disabled />
      </div>
      <div className={css.sheet}>
        <ShortcutRecorderList groups={[{ label: "Actions", items: all }, { label: "Moving around", items: fixed }]} />
      </div>
    </div>
  );
}
