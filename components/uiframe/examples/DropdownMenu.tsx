"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Archive02Icon, Copy01Icon, Delete02Icon, Folder01Icon, FolderTransferIcon, LayoutTable01Icon, MoreHorizontalIcon, PencilEdit02Icon, Share08Icon
} from "@hugeicons/core-free-icons";
import { DropdownMenu } from "../DropdownMenu";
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
