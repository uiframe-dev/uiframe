# Dropdown menu

A button that opens a list of commands, with checkable rows, choices, submenus and full keyboard movement.

- Name: `dropdown-menu`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 12, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add dropdown-menu
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/dropdown-menu.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { DropdownMenu } from "@/components/uiframe/DropdownMenu";
```

## Props

```ts
type DropdownMenuProps = {
  /** Trigger text, and its accessible name when `iconOnly`. */
  label: string;
  items: readonly DropdownMenuItem[];
  /** Leading icon in the trigger. */
  icon?: ReactNode;
  /** Shows only the icon, as a square button. */
  iconOnly?: boolean;
  /** Names the menu when it should differ from the trigger, such as "Actions for Q3 forecast". */
  menuLabel?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  side?: Side;
  align?: Align;
  disabled?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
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

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  /** Square icon button. Give it an aria-label. */
  iconOnly?: boolean;
  /** Shows a spinner in place of the label. The button keeps its width and its focus, and ignores presses. */
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
};

type Side = "top" | "bottom" | "left" | "right";

type Align = "start" | "center" | "end";
```

## Example

Runs as it is after `add dropdown-menu --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Archive02Icon, Copy01Icon, Delete02Icon, Folder01Icon, FolderTransferIcon, LayoutTable01Icon, MoreHorizontalIcon, PencilEdit02Icon, Share08Icon
} from "@hugeicons/core-free-icons";
import { DropdownMenu } from "@/components/uiframe/DropdownMenu";
import css from "./DropdownMenu.module.css";

const icon = (mark: typeof Copy01Icon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;
const folders = ["Finance", "Planning", "Archive 2025"];

export default function DropdownMenuDemo() {
  const [last, setLast] = useState("Edited 12 minutes ago");
  const [owner, setOwner] = useState(true);
  const [updated, setUpdated] = useState(true);
  const [budget, setBudget] = useState(false);
  const [density, setDensity] = useState("comfortable");
  return (
    <div className={css.card}>
      <div className={css.head}>
        <div className={css.title}>
          <span>Q3 forecast</span>
          <span className={css.note} role="status">{last}</span>
        </div>
        <div className={css.actions}>
          <DropdownMenu
            label="View" icon={icon(LayoutTable01Icon)} align="end"
            items={[
              { type: "label", label: "Columns" },
              { type: "checkbox", label: "Owner", checked: owner, onChange: setOwner },
              { type: "checkbox", label: "Last updated", checked: updated, onChange: setUpdated },
              { type: "checkbox", label: "Budget", checked: budget, onChange: setBudget },
              { type: "separator" },
              {
                type: "radio", label: "Row height", value: density, onChange: setDensity, keepOpen: true,
                options: [{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]
              }
            ]}
          />
          <DropdownMenu
            label="Actions for Q3 forecast" iconOnly icon={icon(MoreHorizontalIcon)} align="end"
            items={[
              { label: "Rename", icon: icon(PencilEdit02Icon), shortcut: "R", onSelect: () => setLast("Rename chosen") },
              { label: "Duplicate", icon: icon(Copy01Icon), shortcut: "⌘D", onSelect: () => setLast("A copy was made") },
              {
                type: "submenu", label: "Move to", icon: icon(FolderTransferIcon),
                items: folders.map(name => ({ label: name, icon: icon(Folder01Icon), onSelect: () => setLast(`Moved to ${name}`) }))
              },
              { label: "Share", icon: icon(Share08Icon), description: "Only the owner can share this file", disabled: true },
              { type: "separator" },
              { label: "Archive", icon: icon(Archive02Icon), onSelect: () => setLast("Archived") },
              { label: "Delete forecast", icon: icon(Delete02Icon), shortcut: "⌫", destructive: true, onSelect: () => setLast("Delete chosen") }
            ]}
          />
        </div>
      </div>
      <dl className={css.facts} data-density={density}>
        {owner && <div><dt>Owner</dt><dd>Mira Solberg</dd></div>}
        {updated && <div><dt>Last updated</dt><dd>12 minutes ago</dd></div>}
        {budget && <div><dt>Budget</dt><dd>$48,200</dd></div>}
        <div><dt>Status</dt><dd>In review</dd></div>
      </dl>
    </div>
  );
}
```
