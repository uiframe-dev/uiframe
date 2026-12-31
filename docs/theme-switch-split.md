# Theme switch, split

A theme toggle that opens the new appearance from a seam down the middle of the window.

- Name: `theme-switch-split`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 11, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add theme-switch-split
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/theme-switch-split.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ThemeSwitchSplit } from "@/components/uiframe/ThemeSwitchSplit";
```

## Props

```ts
type ThemeSwitchSplitProps = ThemeSwitchProps;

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

Runs as it is after `add theme-switch-split --example`, which also brings its stylesheet and sample data.

```tsx
import { ThemeSwitchSplit } from "@/components/uiframe/ThemeSwitchSplit";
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
```
