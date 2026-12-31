"use client";

import { Avatar } from "../Avatar";
import { ThemeSwitchRise } from "../ThemeSwitchRise";
import css from "./ThemeSwitchRise.module.css";

const figures = [["Open orders", "42"], ["Due today", "7"], ["On hold", "3"]];

export default function ThemeSwitchRiseDemo() {
  return (
    <div className={css.card}>
      <header className={css.top}>
        <span className={css.name}>Orders</span>
        <ThemeSwitchRise size="sm" className={css.wide} />
        <ThemeSwitchRise size="sm" iconOnly />
        <Avatar name="Nora Lind" size="sm" tone="blue" />
      </header>
      <dl className={css.figures}>
        {figures.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </div>
  );
}
