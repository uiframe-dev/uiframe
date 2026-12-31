"use client";

import { useState, type FormEvent } from "react";
import { Button } from "../Button";
import { PasswordField } from "../PasswordField";
import css from "./PasswordField.module.css";

export default function PasswordFieldDemo() {
  const [current, setCurrent] = useState("meadow-lantern-42");
  const [again, setAgain] = useState("meadow-lantern-24");
  const [checked, setChecked] = useState(true);
  const differs = checked && again !== current;
  function submit(event: FormEvent) { event.preventDefault(); setChecked(true); }
  return (
    <form className={css.form} onSubmit={submit} autoComplete="off">
      <PasswordField label="New password" autoComplete="new-password" value={current} onChange={setCurrent}
        hint="Use the eye to check what you typed" />
      <PasswordField label="Repeat password" autoComplete="new-password" value={again}
        onChange={next => { setAgain(next); setChecked(false); }}
        error={differs ? "The two passwords are different" : undefined}
        success={checked && again ? "Both passwords match" : undefined} />
      <PasswordField label="Recovery phrase" defaultValue="not available" disabled />
      <Button type="submit">Check passwords</Button>
    </form>
  );
}
