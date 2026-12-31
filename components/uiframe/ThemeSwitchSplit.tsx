/* UIFrame. MIT licence. */
"use client";

import { ContrastIcon, MoonStarIcon } from "@hugeicons/core-free-icons";
import { cx } from "./core";
import { ThemeSwitchButton, type ThemeSwitchEffect, type ThemeSwitchProps } from "./ThemeSwitch";
import css from "./ThemeSwitchSplit.module.css";

export type ThemeSwitchSplitProps = ThemeSwitchProps;

/** The next appearance opens to both sides from a seam down the middle of the window, wherever the button sits. */
const split: ThemeSwitchEffect = () => [{ clipPath: "inset(0 50% 0 50%)" }, { clipPath: "inset(0 0 0 0)" }];

export function ThemeSwitchSplit({ className, ...rest }: ThemeSwitchSplitProps) {
  return <ThemeSwitchButton {...rest} className={cx(css.split, className)} effect={split} day={ContrastIcon} night={MoonStarIcon} />;
}

export default ThemeSwitchSplit;
