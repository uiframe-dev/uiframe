# Command palette

A keyboard-first layer that finds pages and runs actions from one search field.

- Name: `command-palette`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add command-palette
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/command-palette.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { CommandPalette } from "@/components/uiframe/CommandPalette";
```

## Props

```ts
type CommandPaletteProps = {
  items: readonly CommandPaletteItem[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Runs the chosen item. The palette closes first. */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Opens and closes the palette with Cmd or Ctrl and K. */
  hotkey?: boolean;
  label?: string;
  placeholder?: string;
  className?: string;
};

type CommandPaletteItem = {
  id: string;
  label: string;
  description?: string;
  /** Heading the item sits under. Default "Actions". */
  group?: string;
  /** Other words people may type for it. */
  keywords?: readonly string[];
  icon?: ReactNode;
  /** One entry per key, for example ["Shift", "N"]. Shown only; binding it is up to the host. */
  shortcut?: readonly string[];
  disabled?: boolean;
};
```

## Example

Runs as it is after `add command-palette --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Archive02Icon, Download01Icon, Folder01Icon, Search01Icon, Settings01Icon, UserAdd01Icon, UserGroupIcon
} from "@hugeicons/core-free-icons";
import { CommandPalette, type CommandPaletteItem } from "@/components/uiframe/CommandPalette";
import { Button } from "@/components/uiframe/Button";
import { glyph } from "@/components/uiframe/core";
import css from "./CommandPalette.module.css";

const items: CommandPaletteItem[] = [
  { id: "new", group: "Create", label: "New customer", description: "Add a record by hand", shortcut: ["Shift", "N"], keywords: ["add", "record"], icon: <HugeiconsIcon icon={Add01Icon} {...glyph} /> },
  { id: "invite", group: "Create", label: "Invite teammate", description: "Send an email invitation", keywords: ["member", "user"], icon: <HugeiconsIcon icon={UserAdd01Icon} {...glyph} /> },
  { id: "customers", group: "Go to", label: "Customers", shortcut: ["G", "C"], icon: <HugeiconsIcon icon={UserGroupIcon} {...glyph} /> },
  { id: "projects", group: "Go to", label: "Projects", shortcut: ["G", "P"], icon: <HugeiconsIcon icon={Folder01Icon} {...glyph} /> },
  { id: "settings", group: "Go to", label: "Workspace settings", keywords: ["preferences", "billing"], shortcut: ["G", "S"], icon: <HugeiconsIcon icon={Settings01Icon} {...glyph} /> },
  { id: "export", group: "This view", label: "Export as CSV", description: "Current filters apply", keywords: ["download", "spreadsheet"], icon: <HugeiconsIcon icon={Download01Icon} {...glyph} /> },
  { id: "archive", group: "This view", label: "Archive selection", description: "Select a record first", disabled: true, icon: <HugeiconsIcon icon={Archive02Icon} {...glyph} /> }
];

export default function CommandPaletteDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState("");
  return (
    <div className={css.stage}>
      <Button variant="secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <HugeiconsIcon icon={Search01Icon} {...glyph} />Search commands
      </Button>
      <p className={css.note} role="status">{last ? `Ran “${last}”` : "Or press Cmd K, Ctrl K on Windows"}</p>
      <CommandPalette items={items} open={open} onOpenChange={setOpen} hotkey onSelect={item => setLast(item.label)} />
    </div>
  );
}
```
