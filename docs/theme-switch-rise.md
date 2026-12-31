# Theme switch, rise

A calm theme toggle for product headers, where the new appearance comes up from the bottom edge.

- Name: `theme-switch-rise`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 11, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add theme-switch-rise
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/theme-switch-rise.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ThemeSwitchRise } from "@/components/uiframe/ThemeSwitchRise";
```

## Props

```ts
type ThemeSwitchRiseProps = ThemeSwitchProps;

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

Runs as it is after `add theme-switch-rise --example`, which also brings its stylesheet and sample data.

```tsx
import { Avatar } from "@/components/uiframe/Avatar";
import { ThemeSwitchRise } from "@/components/uiframe/ThemeSwitchRise";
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
```
