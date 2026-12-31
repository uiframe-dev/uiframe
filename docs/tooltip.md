# Tooltip

Names or explains a control on hover and keyboard focus.

- Name: `tooltip`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `motion@^15.0.3`
- Files: 5, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add tooltip
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/tooltip.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Tooltip } from "@/components/uiframe/Tooltip";
```

## Props

```ts
type TooltipProps = Omit<HTMLAttributes<HTMLElement>, "content" | "children"> & {
  /** A short phrase. Never the only place an instruction lives: on touch only a passive help mark
   *  (`<span tabIndex={0}>`) opens it, buttons and links keep their tap. */
  content: ReactNode;
  /** One focusable control. */
  children: ReactElement;
  /** Key hint shown after the text. */
  shortcut?: string;
  side?: Side;
  align?: Align;
  /** Milliseconds of hover before it opens. Moving on to a neighbour skips the wait. */
  delay?: number;
  ref?: Ref<HTMLElement>;
};

type Side = "top" | "bottom" | "left" | "right";

type Align = "start" | "center" | "end";
```

## Example

Runs as it is after `add tooltip --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArchiveIcon, Copy01Icon, Download01Icon, HelpCircleIcon, Share08Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { glyph, VisuallyHidden } from "@/components/uiframe/core";
import { Tooltip } from "@/components/uiframe/Tooltip";
import css from "./Tooltip.module.css";

const tools = [
  { name: "Copy link", keys: "⌘ L", icon: Copy01Icon }, { name: "Share", keys: "S", icon: Share08Icon },
  { name: "Export as CSV", keys: "E", icon: Download01Icon }, { name: "Archive", keys: "A", icon: ArchiveIcon }
];

export default function TooltipDemo() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div className={css.stage}>
      <div className={css.bar} role="group" aria-label="Record actions">
        {tools.map(tool => {
          // A press closes the tooltip, so the button itself confirms; the tooltip follows when it is open or opened next.
          const done = copied && tool.name === "Copy link";
          return (
            <Tooltip key={tool.name} content={done ? "Copied to the clipboard" : tool.name} shortcut={done ? undefined : tool.keys}>
              <Button variant="ghost" iconOnly aria-label={tool.name} data-done={done || undefined} onClick={tool.name === "Copy link" ? () => setCopied(true) : undefined}>
                <HugeiconsIcon icon={done ? Tick02Icon : tool.icon} {...glyph} />
              </Button>
            </Tooltip>
          );
        })}
        <VisuallyHidden role="status">{copied ? "Link copied to the clipboard" : ""}</VisuallyHidden>
      </div>
      <p className={css.fact}>
        Storage used: 32 GB
        <Tooltip content="Counts files, media and backups. Deleted files stop counting after 30 days.">
          <span tabIndex={0} role="img" aria-label="What counts as storage" className={css.help}><HugeiconsIcon icon={HelpCircleIcon} {...glyph} size={16} /></span>
        </Tooltip>
      </p>
      <div className={css.sides}>
        {(["left", "top", "bottom", "right"] as const).map(side => (
          <Tooltip key={side} side={side} content={side === "bottom" ? "Longer help wraps at a comfortable width instead of running across the page." : `Opens on the ${side}`}>
            <Button variant="secondary" size="sm">{side[0].toUpperCase() + side.slice(1)}</Button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
```
