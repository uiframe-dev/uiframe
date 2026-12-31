"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Comment01Icon, FileEditIcon, Rocket01Icon, Search01Icon, SourceCodeIcon } from "@hugeicons/core-free-icons";
import { Badge } from "../Badge";
import { ReorderableList, type ReorderableListItem } from "../ReorderableList";
import css from "./ReorderableList.module.css";

const icon = (drawing: typeof Rocket01Icon) => <HugeiconsIcon icon={drawing} size={16} strokeWidth={1.6} aria-hidden />;
const start: ReorderableListItem[] = [
  { id: "search", title: "Fix search in the archive", description: "Results miss closed orders", leading: icon(Search01Icon), trailing: <Badge tone="red">Urgent</Badge> },
  { id: "import", title: "Import customers from a spreadsheet", description: "Map columns, preview, then confirm", leading: icon(SourceCodeIcon), trailing: <Badge tone="blue">Feature</Badge> },
  { id: "copy", title: "Rewrite the empty states", description: "Say what to do next", leading: icon(FileEditIcon) },
  { id: "calls", title: "Call three wholesale customers", description: "Ask how they reorder", leading: icon(Comment01Icon) },
  { id: "release", title: "Prepare the December release", leading: icon(Rocket01Icon) }
];

export default function ReorderableListDemo() {
  const [items, setItems] = useState(start);
  return (
    <div className={css.demo}>
      <ReorderableList label="This week's priorities" value={items} onChange={setItems} numbered />
      <p>Drag a handle, or focus it and press Space, then the arrow keys.</p>
    </div>
  );
}
