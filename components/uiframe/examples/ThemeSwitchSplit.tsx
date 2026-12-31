"use client";

import { ThemeSwitchSplit } from "../ThemeSwitchSplit";
import css from "./ThemeSwitchSplit.module.css";

export default function ThemeSwitchSplitDemo() {
  return (
    <div className={css.card}>
      <p className={css.title}>Read it your way</p>
      <p className={css.note}>The page opens from the centre, so the switch can sit anywhere.</p>
      <div className={css.row}>
        <ThemeSwitchSplit size="lg" />
        <ThemeSwitchSplit size="lg" iconOnly />
      </div>
    </div>
  );
}
