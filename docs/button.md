# Button

Starts one action, in four weights and three sizes, with a loading state that keeps its width.

- Name: `button`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: none beyond React 19
- Files: 3, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add button
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/button.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Button } from "@/components/uiframe/Button";
```

## Props

```ts
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  /** Square icon button. Give it an aria-label. */
  iconOnly?: boolean;
  /** Shows a spinner in place of the label. The button keeps its width and its focus, and ignores presses. */
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
};
```

## Example

Runs as it is after `add button --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowRight01Icon, Delete02Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { glyph } from "@/components/uiframe/core";
import css from "./Button.module.css";

export default function ButtonDemo() {
  const [phase, setPhase] = useState<"idle" | "saving" | "saved">("idle");
  const [following, setFollowing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function save() {
    setPhase("saving");
    timer.current = setTimeout(() => {
      setPhase("saved");
      timer.current = setTimeout(() => setPhase("idle"), 1800);
    }, 1200);
  }

  return (
    <div className={css.demo}>
      <div className={css.row}>
        <Button loading={phase === "saving"} onClick={save}>{phase === "saved" ? "Saved" : "Save changes"}</Button>
        <Button variant="secondary">Preview</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger"><HugeiconsIcon icon={Delete02Icon} {...glyph} />Delete</Button>
      </div>
      <div className={css.row}>
        <Button size="sm" variant="secondary"><HugeiconsIcon icon={Add01Icon} {...glyph} />Add contact</Button>
        <Button size="md" variant="secondary" aria-pressed={following} onClick={() => setFollowing(!following)}>
          {following ? "Following this project" : "Follow"}
        </Button>
        <Button size="lg">Continue<HugeiconsIcon icon={ArrowRight01Icon} {...glyph} /></Button>
        <Button variant="secondary" iconOnly aria-label="More actions"><HugeiconsIcon icon={MoreHorizontalIcon} {...glyph} /></Button>
      </div>
      <div className={css.row}>
        <Button disabled>Save changes</Button>
        <Button variant="secondary" disabled>Preview</Button>
        <Button variant="ghost" disabled>Cancel</Button>
        <Button variant="danger" disabled>Delete</Button>
      </div>
      <span className={css.said} role="status">{phase === "saving" ? "Saving your changes" : phase === "saved" ? "Your changes are saved" : "Press Save changes to see it work"}</span>
    </div>
  );
}
```
