"use client";

import { useState } from "react";
import { Rating } from "../Rating";
import css from "./Rating.module.css";

export default function RatingDemo() {
  const [score, setScore] = useState(4);
  return (
    <div className={css.card}>
      <Rating label="How was the support you got?" size="lg" value={score} onChange={setScore}
        words={["Poor", "Fair", "Good", "Great", "Excellent"]}
        hint={score ? "Press the same star again to clear it" : "Your answer goes to the team lead"} />
      <Rating label="Packaging" half defaultValue={3.5} />
      <div className={css.shown}>
        <Rating label="Average this month" size="sm" readOnly value={4.3} />
        <Rating label="Locked after review" size="sm" defaultValue={2} disabled />
      </div>
    </div>
  );
}
