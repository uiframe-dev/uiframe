/* UIFrame. MIT licence. */
"use client";

import { useCallback, useLayoutEffect, useSyncExternalStore, type ReactNode } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { Button } from "./Button";
import { Tooltip } from "./Tooltip";
import { cx, glyph } from "./core";
import css from "./ThemeSwitch.module.css";

export type ThemeSwitchTheme = "light" | "dark";

/** Describes how the next appearance uncovers the page: keyframes for the incoming picture, given the pressed button. */
export type ThemeSwitchEffect = (origin: HTMLElement) => Keyframe[];

export type ThemeSwitchProps = {
  /** Visible text, and the accessible name. The pressed state carries on or off, so the name never changes. */
  label?: string;
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Called after the page has taken the new theme. */
  onChange?: (theme: ThemeSwitchTheme) => void;
  className?: string;
};

// The storage key doubles as the name of the window event that announces a change.
const KEY = "uiframe-theme";
const isTheme = (value: unknown): value is ThemeSwitchTheme => value === "light" || value === "dark";
const current = (): ThemeSwitchTheme => document.documentElement.dataset.theme === "dark" ? "dark" : "light";

function commit(next: ThemeSwitchTheme) {
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(KEY, next); } catch { /* Storage can be blocked; the choice then lasts for this page. */ }
  window.dispatchEvent(new CustomEvent(KEY, { detail: next }));
}

/** <html> is the single source of truth: other switches, other tabs and host code that writes data-theme all arrive here. */
function subscribe(notify: () => void) {
  const fromTab = (event: StorageEvent) => {
    if (event.key === KEY && isTheme(event.newValue)) {
      document.documentElement.dataset.theme = event.newValue;
      notify();
    }
  };
  const watch = new MutationObserver(notify);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener(KEY, notify);
  window.addEventListener("storage", fromTab);
  return () => {
    watch.disconnect();
    window.removeEventListener(KEY, notify);
    window.removeEventListener("storage", fromTab);
  };
}

let running = 0;

function transition(next: ThemeSwitchTheme, effect: ThemeSwitchEffect, origin: HTMLElement) {
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm || typeof document.startViewTransition !== "function") { commit(next); return; }
  const turn = ++running;
  const frames = effect(origin);
  root.classList.add(css.shift);
  const view = document.startViewTransition(() => commit(next));
  view.ready.then(() => {
    root.animate(frames, {
      duration: 460, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "both", pseudoElement: "::view-transition-new(root)"
    });
  }, () => { /* A quicker second press skips this one; the theme itself is already set. */ });
  const done = () => { if (turn === running) root.classList.remove(css.shift); };
  view.finished.then(done, done);
}

/** The page theme and a setter that also saves it. `theme` is null on the server and until hydration. */
export function useThemeSwitch() {
  const theme = useSyncExternalStore<ThemeSwitchTheme | null>(subscribe, current, () => null);
  // Hosts normally set data-theme before first paint. When they do not, a saved choice still applies.
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.dataset.theme) return;
    try {
      const saved = localStorage.getItem(KEY);
      if (isTheme(saved)) root.dataset.theme = saved;
    } catch { /* Storage can be blocked. */ }
  }, []);
  const change = useCallback((next: ThemeSwitchTheme, effect?: ThemeSwitchEffect, origin?: HTMLElement) => {
    if (effect && origin) transition(next, effect, origin);
    else commit(next);
  }, []);
  return { theme, change };
}

/** The button behind every theme switch. CSS picks the icon from data-theme, so it is right before React runs. */
export function ThemeSwitchButton({
  label = "Dark mode", iconOnly = false, size = "md", disabled, onChange, className, effect, day, night
}: ThemeSwitchProps & { effect: ThemeSwitchEffect; day: IconSvgElement; night: IconSvgElement }) {
  const { theme, change } = useThemeSwitch();
  const text: ReactNode = iconOnly ? null : label;
  const button = (
    <Button
      variant="secondary"
      size={size}
      iconOnly={iconOnly}
      disabled={disabled}
      className={cx(css.root, className)}
      aria-label={iconOnly ? label : undefined}
      aria-pressed={theme === null ? undefined : theme === "dark"}
      onClick={event => {
        const next = current() === "dark" ? "light" : "dark";
        change(next, effect, event.currentTarget);
        onChange?.(next);
      }}
    >
      <span className={css.faces}>
        <span className={cx(css.face, css.day)}><HugeiconsIcon {...glyph} icon={day} size={18} /></span>
        <span className={cx(css.face, css.night)}><HugeiconsIcon {...glyph} icon={night} size={18} /></span>
      </span>
      {text}
    </Button>
  );
  return iconOnly ? <Tooltip content={label}>{button}</Tooltip> : button;
}

/** A circle that grows from the middle of the button to the farthest corner of the window. */
const reveal: ThemeSwitchEffect = origin => {
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  return [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.ceil(reach)}px at ${x}px ${y}px)` }];
};

export function ThemeSwitch(props: ThemeSwitchProps) {
  return <ThemeSwitchButton {...props} effect={reveal} day={Sun03Icon} night={Moon02Icon} />;
}

export default ThemeSwitch;
