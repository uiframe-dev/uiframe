"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { File02Icon, Folder01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { ExpandingSearch, type ExpandingSearchItem } from "../ExpandingSearch";
import css from "./ExpandingSearch.module.css";

const icon = (shape: typeof Folder01Icon) => <HugeiconsIcon icon={shape} size={16} strokeWidth={1.6} />;
const items: ExpandingSearchItem[] = [
  { id: "p1", title: "Warehouse move", group: "Projects", meta: "Updated today", icon: icon(Folder01Icon), keywords: ["logistics"] },
  { id: "p2", title: "Supplier review", group: "Projects", meta: "Updated on Tuesday", icon: icon(Folder01Icon) },
  { id: "p3", title: "Returns portal", group: "Projects", meta: "Updated last week", icon: icon(Folder01Icon), keywords: ["refund"] },
  { id: "d1", title: "Packing guidelines", group: "Documents", meta: "Warehouse move", icon: icon(File02Icon) },
  { id: "d2", title: "Return rates by region", group: "Documents", meta: "Returns portal", icon: icon(File02Icon) },
  { id: "d3", title: "Supplier contract template", group: "Documents", meta: "Supplier review", icon: icon(File02Icon) },
  { id: "u1", title: "Renée Walden", group: "People", meta: "Operations", icon: icon(UserIcon) },
  { id: "u2", title: "Tomas Reyk", group: "People", meta: "Purchasing", icon: icon(UserIcon) }
];

export default function ExpandingSearchDemo() {
  const [picked, setPicked] = useState<ExpandingSearchItem | null>(null);
  // On a narrow header the title steps aside while the search is open, so the field gets the whole bar.
  const [searching, setSearching] = useState(false);
  return (
    <div className={css.app}>
      <div className={css.bar} data-searching={searching || undefined}>
        <strong>Workspace</strong>
        <ExpandingSearch label="Search workspace" placeholder="Search workspace" items={items}
          suggestions={[items[0], items[4], items[6]]} onSelect={setPicked} onExpandedChange={setSearching} />
      </div>
      <div className={css.body}>
        <p>{picked ? picked.title : "Nothing open yet"}</p>
        <p>{picked ? `${picked.group}, ${picked.meta}` : "Open the search and try “ret” or “renee”"}</p>
      </div>
      <div className={css.small}>
        <span>Team</span>
        <ExpandingSearch label="Search people" items={items.filter(item => item.group === "People")} anchor="start" expandedWidth={260} onSelect={setPicked} />
      </div>
    </div>
  );
}
