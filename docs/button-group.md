# Button group

Related actions on the same thing, joined into one surface with a shared highlight.

- Name: `button-group`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 13, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add button-group
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/button-group.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ButtonGroup } from "@/components/uiframe/ButtonGroup";
```

## Props

```ts
type ButtonGroupProps = {
  /** Accessible name of the group. */
  label: string;
  items: readonly ButtonGroupItem[];
  /** Adds a chevron segment with the less common actions. */
  menu?: { label: string; items: readonly DropdownMenuItem[] };
  variant?: "outline" | "solid";
  size?: "sm" | "md";
  orientation?: "horizontal" | "vertical";
  /** Segments with an icon drop their text when the row does not fit. */
  collapse?: boolean;
  disabled?: boolean;
  className?: string;
};

type ButtonGroupItem = {
  id: string;
  /** Visible text and accessible name. */
  label: string;
  /** Every label this segment can show, so its width never changes. */
  reserve?: readonly string[];
  icon?: ReactNode;
  iconOnly?: boolean;
  /** A live value shown instead of the label, such as a zoom level. */
  content?: ReactNode;
  href?: string;
  disabled?: boolean;
  onSelect?: () => void;
};

type DropdownMenuItem =
  | DropdownMenuAction | DropdownMenuCheck | DropdownMenuRadio | DropdownMenuSubmenu
  | { type: "separator"; id?: string }
  | { type: "label"; id?: string; label: string }
  /** Anything else inside the menu. Give a focusable row `data-menu-row` to join arrow-key movement and the
   *  highlight, and a line that holds several controls `data-menu-surface` so the highlight covers all of it. */
  | { type: "custom"; id: string; content: ReactNode };

type DropdownMenuAction = RowBase & {
  type?: "action";
  /** A quiet second line under the label. */
  description?: string;
  /** Shown at the end of the row, such as "⌘D". The menu does not bind the key. */
  shortcut?: string;
  /** Renders a link instead of a button. */
  href?: string;
  destructive?: boolean;
  /** Shows a spinner in place of the icon and ignores presses. */
  busy?: boolean;
  /** Leaves the menu open after the press. */
  keepOpen?: boolean;
  onSelect?: () => void;
};

type RowBase = { id?: string; label: string; icon?: ReactNode; disabled?: boolean };

type DropdownMenuCheck = RowBase & {
  type: "checkbox"; checked: boolean; onChange: (checked: boolean) => void; shortcut?: string;
  /** Checkboxes keep the menu open unless this is false. */
  keepOpen?: boolean;
};

type DropdownMenuRadio = {
  type: "radio"; id?: string;
  /** Heading above the options, and the name of the group. */
  label: string;
  value: string; onChange: (value: string) => void; keepOpen?: boolean;
  options: readonly { value: string; label: string; icon?: ReactNode; disabled?: boolean }[];
};

type DropdownMenuSubmenu = RowBase & { type: "submenu"; items: readonly DropdownMenuItem[] };
```

## Example

Runs as it is after `add button-group --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Archive02Icon, Copy01Icon, Delete02Icon, Link01Icon, MailReply01Icon, MailReplyAll01Icon, PinIcon, Remove01Icon, SentIcon, Tick02Icon
} from "@hugeicons/core-free-icons";
import { ButtonGroup } from "@/components/uiframe/ButtonGroup";
import css from "./ButtonGroup.module.css";

const icon = (mark: typeof SentIcon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;

export default function ButtonGroupDemo() {
  const [shared, setShared] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [note, setNote] = useState("");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function share() {
    setShared(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShared(false), 1800);
  }
  const zoomItems = [
    { id: "out", label: "Zoom out", icon: icon(Remove01Icon), iconOnly: true, disabled: zoom <= 50, onSelect: () => setZoom(now => now - 25) },
    { id: "reset", label: "Reset zoom", content: `${zoom}%`, onSelect: () => setZoom(100) },
    { id: "in", label: "Zoom in", icon: icon(Add01Icon), iconOnly: true, disabled: zoom >= 200, onSelect: () => setZoom(now => now + 25) }
  ];
  return (
    <div className={css.wrap}>
      <ButtonGroup
        label="Document actions"
        items={[
          { id: "share", label: shared ? "Shared" : "Share", reserve: ["Share", "Shared"], icon: icon(shared ? Tick02Icon : Link01Icon), onSelect: share },
          { id: "duplicate", label: "Duplicate", icon: icon(Copy01Icon), onSelect: () => setNote("A copy was made") },
          { id: "archive", label: "Archive", icon: icon(Archive02Icon), onSelect: () => setNote("Moved to the archive") }
        ]}
        menu={{
          label: "More document actions",
          items: [
            { label: "Pin to sidebar", icon: icon(PinIcon), onSelect: () => setNote("Pinned to the sidebar") },
            { type: "separator" },
            { label: "Delete document", icon: icon(Delete02Icon), destructive: true, onSelect: () => setNote("Delete chosen") }
          ]
        }}
      />
      <ButtonGroup
        variant="solid" label="Reply to message"
        items={[
          { id: "reply", label: "Reply", icon: icon(MailReply01Icon), onSelect: () => setNote("Replying to Ines") },
          { id: "all", label: "Reply all", icon: icon(MailReplyAll01Icon), onSelect: () => setNote("Replying to 4 people") },
          { id: "forward", label: "Forward", icon: icon(SentIcon), onSelect: () => setNote("Choose who to forward to") }
        ]}
      />
      <div className={css.row}>
        <ButtonGroup size="sm" label="Zoom" items={zoomItems} />
        <ButtonGroup size="sm" orientation="vertical" label="Map zoom" items={[zoomItems[2], zoomItems[0]]} />
        <ButtonGroup size="sm" disabled label="History" items={[{ id: "undo", label: "Undo" }, { id: "redo", label: "Redo" }]} />
      </div>
      <p className={css.note} role="status">{note}</p>
    </div>
  );
}
```
