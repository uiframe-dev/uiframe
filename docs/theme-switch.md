# Theme switch

A light and dark toggle that uncovers the new theme in a circle from the button and remembers the choice.

- Name: `theme-switch`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 9, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add theme-switch
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/theme-switch.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ThemeSwitch } from "@/components/uiframe/ThemeSwitch";
```

## Props

```ts
type ThemeSwitchProps = {
  /** Visible text, and the accessible name. The pressed state carries on or off, so the name never changes. */
  label?: string;
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Called after the page has taken the new theme. */
  onChange?: (theme: ThemeSwitchTheme) => void;
  className?: string;
};

type ThemeSwitchTheme = "light" | "dark";
```

## Example

Runs as it is after `add theme-switch --example`, which also brings its stylesheet and sample data.

```tsx
import { ThemeSwitch, useThemeSwitch } from "@/components/uiframe/ThemeSwitch";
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
```
