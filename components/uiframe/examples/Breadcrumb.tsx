"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Home01Icon } from "@hugeicons/core-free-icons";
import { Breadcrumb } from "../Breadcrumb";
import { Button } from "../Button";
import { glyph } from "../core";
import css from "./Breadcrumb.module.css";

const tree = ["Workspace", "Contracts", "2026", "Renewals", "Harbour Row"];

export default function BreadcrumbDemo() {
  const [depth, setDepth] = useState(3);
  return (
    <div className={css.stage}>
      <div className={css.card}>
        <Breadcrumb label="Folder" items={tree.slice(0, depth).map((label, index) => ({
          label, onClick: () => setDepth(index + 1), icon: index === 0 ? <HugeiconsIcon icon={Home01Icon} {...glyph} size={14} /> : undefined
        }))} />
        <Button size="sm" variant="secondary" aria-disabled={depth === tree.length || undefined} onClick={() => setDepth(Math.min(tree.length, depth + 1))}>
          {depth === tree.length ? "Deepest folder" : `Open ${tree[depth]}`}
        </Button>
      </div>
      <div className={css.card}>
        <Breadcrumb label="Folded path" maxItems={3} items={["Help", "Records", "Importing", "Matching rules", "Duplicate emails"].map(label => ({ label, href: "#" + label.toLowerCase().replace(" ", "-") }))} />
      </div>
    </div>
  );
}
