/* UIFrame. MIT licence. */
"use client";

import { MoonsetIcon, SunriseIcon } from "@hugeicons/core-free-icons";
import { cx } from "./core";
import { ThemeSwitchButton, type ThemeSwitchEffect, type ThemeSwitchProps } from "./ThemeSwitch";
import css from "./ThemeSwitchRise.module.css";

export type ThemeSwitchRiseProps = ThemeSwitchProps;

/** The next appearance comes up from the bottom edge and settles the last few pixels into place. */
const rise: ThemeSwitchEffect = () => [
  { clipPath: "inset(100% 0 0 0)", translate: "0 28px" },
  { clipPath: "inset(0 0 0 0)", translate: "0 0" }
];

export function ThemeSwitchRise({ className, ...rest }: ThemeSwitchRiseProps) {
  return <ThemeSwitchButton {...rest} className={cx(css.rise, className)} effect={rise} day={SunriseIcon} night={MoonsetIcon} />;
}

export default ThemeSwitchRise;
