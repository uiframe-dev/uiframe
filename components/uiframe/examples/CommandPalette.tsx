"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Archive02Icon, Download01Icon, Folder01Icon, Search01Icon, Settings01Icon, UserAdd01Icon, UserGroupIcon
} from "@hugeicons/core-free-icons";
import { CommandPalette, type CommandPaletteItem } from "../CommandPalette";
import { Button } from "../Button";
import { glyph } from "../core";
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
