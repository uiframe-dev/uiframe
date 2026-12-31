"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { DeliveryTruck01Icon, Invoice01Icon } from "@hugeicons/core-free-icons";
import { ExpandableCard } from "../ExpandableCard";
import { glyph } from "../core";
import css from "./ExpandableCard.module.css";

const Facts = ({ rows }: { rows: [string, string][] }) => (
  <dl className={css.facts}>{rows.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
);

export default function ExpandableCardDemo() {
  return (
    <div className={css.stage}>
      <ExpandableCard
        defaultOpen width={400} expandedWidth={520} leading={<HugeiconsIcon icon={DeliveryTruck01Icon} {...glyph} size={20} />}
        title="Delivery to Harbour Row" description="Arrives today, 11:00 to 12:00"
      ><Facts rows={[["Carrier", "Own fleet, route 12"], ["Parcels", "2 of 2 loaded"], ["Instructions", "Ring at the side gate, then call the site manager"]]} /></ExpandableCard>
      <ExpandableCard
        width={400} expandedWidth={520} leading={<HugeiconsIcon icon={Invoice01Icon} {...glyph} size={20} />}
        title="Invoice INV-3071" description="€1,240.00, due 14 April"
      ><Facts rows={[["Net", "€1,033.33"], ["VAT", "€206.67"], ["Reference", "Spring order"]]} /></ExpandableCard>
    </div>
  );
}
