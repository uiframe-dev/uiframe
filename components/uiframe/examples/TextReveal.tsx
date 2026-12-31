"use client";

import { useState } from "react";
import { Button } from "../Button";
import { TextReveal } from "../TextReveal";
import css from "./TextReveal.module.css";

export default function TextRevealDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className={css.demo}>
      <TextReveal key={"title" + round} as="h2" className={css.title} text={"Every record,\nready when you are"} />
      <TextReveal key={"copy" + round} as="p" className={css.copy} delay={.3}
        text="Search, sort and edit your customers in one place. Nothing is saved until the server says so." />
      <Button variant="secondary" size="sm" onClick={() => setRound(round + 1)}>Play again</Button>
    </div>
  );
}
