"use client";

import { ThemeSwitch, useThemeSwitch } from "../ThemeSwitch";
import css from "./ThemeSwitch.module.css";

export default function ThemeSwitchDemo() {
  const { theme } = useThemeSwitch();
  return (
    <div className={css.card}>
      <header className={css.top}>
        <strong className={css.name}>Workspace</strong>
        <ThemeSwitch iconOnly />
      </header>
      <div className={css.setting}>
        <div>
          <p className={css.title}>Appearance</p>
          <p className={css.note}>
            {theme ? `This page is ${theme}. ` : ""}Both switches follow each other, and other open tabs follow too.
          </p>
        </div>
        <ThemeSwitch />
      </div>
    </div>
  );
}
