"use client";

import { useState, type FormEvent } from "react";
import { Button } from "../Button";
import { PasswordStrength, passwordStrengthScore } from "../PasswordStrength";
import css from "./PasswordStrength.module.css";

const tries = [["Common", "Password1!"], ["Short", "k7#Q"], ["Mixed", "Harbor72lamp"], ["Phrase", "quiet otters fold paper maps"]] as const;

export default function PasswordStrengthDemo() {
  const [password, setPassword] = useState("Harbor72lamp");
  const [saved, setSaved] = useState(false);
  const { level } = passwordStrengthScore(password);
  function change(next: string) {
    setPassword(next);
    setSaved(false);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (level >= 3) setSaved(true);
  }
  return (
    <form className={css.card} onSubmit={submit}>
      <PasswordStrength label="New password" value={password} onChange={change} />
      <div className={css.save}>
        <Button type="submit" disabled={level < 3}>Save password</Button>
        <p role="status">{saved ? "Password saved" : ""}</p>
      </div>
      <div className={css.tries}>
        <p>Try an example</p>
        {tries.map(([name, text]) => (
          <Button key={name} size="sm" variant="secondary" onClick={() => change(text)}>{name}</Button>
        ))}
      </div>
    </form>
  );
}
