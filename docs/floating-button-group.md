# Floating button group

A compact tray of tools for an editor or canvas, with one highlight that moves between buttons.

- Name: `floating-button-group`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `motion@^15.0.3`
- Files: 10, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add floating-button-group
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/floating-button-group.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { FloatingButtonGroup } from "@/components/uiframe/FloatingButtonGroup";
```

## Props

```ts
type FloatingButtonGroupProps = {
  /** Accessible name of the toolbar. */
  label: string;
  items: readonly FloatingButtonGroupItem[];
  /** "floating" lifts the tray over content such as a canvas. "muted" sits quietly on a page. */
  variant?: "muted" | "floating";
  size?: "sm" | "md";
  orientation?: "horizontal" | "vertical";
  /** Shows every item that has an icon as an icon only. An item's own `iconOnly` wins. */
  iconOnly?: boolean;
  tooltipSide?: Side;
  onAction?: (id: string) => void;
  className?: string;
};

type FloatingButtonGroupItem = FloatingButtonGroupAction | { type: "separator"; id?: string };

type FloatingButtonGroupAction = {
  type?: "action";
  id: string;
  /** Visible text and accessible name. With `iconOnly` it moves into a tooltip. */
  label: string;
  /** Every label this button can show, so its width never changes. */
  reserve?: readonly string[];
  icon?: ReactNode;
  iconOnly?: boolean;
  /** Marks an action that switches a mode on, such as Present. */
  pressed?: boolean;
  /** Shown in the tooltip only. The group does not bind the key. */
  shortcut?: string;
  disabled?: boolean;
  onSelect?: () => void;
};

type Side = "top" | "bottom" | "left" | "right";
```

## Example

Runs as it is after `add floating-button-group --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Comment01Icon, Cursor01Icon, FitToScreenIcon, Link01Icon, PlayIcon, Redo02Icon, Remove01Icon, SquareIcon, StopIcon, TextIcon, Tick02Icon, Undo02Icon
} from "@hugeicons/core-free-icons";
import { FloatingButtonGroup, type FloatingButtonGroupItem } from "@/components/uiframe/FloatingButtonGroup";
import css from "./FloatingButtonGroup.module.css";

const icon = (mark: typeof Undo02Icon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;

export default function FloatingButtonGroupDemo() {
  const [past, setPast] = useState([1, 2, 3]);
  const [ahead, setAhead] = useState<number[]>([]);
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [tool, setTool] = useState("select");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Share gives up its text on a phone, so the tray keeps clear of the board's edges.
  const actions = (compact: boolean): FloatingButtonGroupItem[] => [
    { id: "undo", label: "Undo", icon: icon(Undo02Icon), iconOnly: true, shortcut: "⌘Z", disabled: !past.length, onSelect: () => { setAhead(now => [past[past.length - 1], ...now]); setPast(now => now.slice(0, -1)); } },
    { id: "redo", label: "Redo", icon: icon(Redo02Icon), iconOnly: true, shortcut: "⇧⌘Z", disabled: !ahead.length, onSelect: () => { setPast(now => [...now, ahead[0]]); setAhead(now => now.slice(1)); } },
    { type: "separator" },
    {
      id: "share", iconOnly: compact, label: copied ? "Copied" : "Share", reserve: ["Share", "Copied"], icon: icon(copied ? Tick02Icon : Link01Icon),
      onSelect: () => { setCopied(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setCopied(false), 1800); }
    },
    { type: "separator" },
    { id: "present", label: presenting ? "Stop" : "Present", reserve: ["Present", "Stop"], icon: icon(presenting ? StopIcon : PlayIcon), pressed: presenting, onSelect: () => setPresenting(!presenting) }
  ];
  const notes = ["Interview six guests", "Draft the welcome mail", "Book the small room"].slice(0, past.length);
  return (
    <div className={css.board}>
      <div className={css.notes} style={{ scale: zoom }}>{notes.map(text => <span key={text} className={css.sticky}>{text}</span>)}</div>
      <div className={css.rail}>
        <FloatingButtonGroup
          size="sm" orientation="vertical" variant="floating" iconOnly label="Board tools"
          items={[
            { id: "select", label: "Select", icon: icon(Cursor01Icon), shortcut: "V", pressed: tool === "select", onSelect: () => setTool("select") },
            { id: "shape", label: "Shape", icon: icon(SquareIcon), shortcut: "S", pressed: tool === "shape", onSelect: () => setTool("shape") },
            { id: "text", label: "Text", icon: icon(TextIcon), shortcut: "T", pressed: tool === "text", onSelect: () => setTool("text") },
            { id: "comment", label: "Comment", icon: icon(Comment01Icon), shortcut: "C", pressed: tool === "comment", onSelect: () => setTool("comment") },
            { type: "separator" },
            { id: "in", label: "Zoom in", icon: icon(Add01Icon), disabled: zoom >= 1.3, onSelect: () => setZoom(now => now + .15) },
            { id: "out", label: "Zoom out", icon: icon(Remove01Icon), disabled: zoom <= .7, onSelect: () => setZoom(now => now - .15) },
            { id: "fit", label: "Zoom to fit", icon: icon(FitToScreenIcon), onSelect: () => setZoom(1) }
          ]}
        />
      </div>
      <div className={css.bar} data-density="full"><FloatingButtonGroup variant="floating" label="Board actions" items={actions(false)} /></div>
      <div className={css.bar} data-density="compact"><FloatingButtonGroup variant="floating" label="Board actions" items={actions(true)} /></div>
    </div>
  );
}
```
