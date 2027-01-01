"use client";

import { useState } from "react";
import { ResizablePanels } from "../ResizablePanels";
import css from "./ResizablePanels.module.css";

const cases = [
  ["Address change", "Mara Lindqvist", "The new address is Harbour Row, Unit 4. Please update the open order as well."],
  ["Invoice question", "Alder House", "We received two invoices for the same delivery. Which one should we pay?"],
  ["Return label", "Fenwick Library", "One box arrived damaged. Could you send a label for the return?"]
];

/** Whole shares that always total 100: the last one takes what the others leave. */
function shares(sizes: number[]) {
  const whole = sizes.slice(0, -1).map(size => Math.round(size));
  return [...whole, 100 - whole.reduce((sum, size) => sum + size, 0)].join(" / ");
}

export default function ResizablePanelsDemo() {
  const [open, setOpen] = useState(0);
  const [sizes, setSizes] = useState<number[]>([]);
  return (
    <div className={css.stage}>
      <div className={css.frame}>
        <ResizablePanels
          label="Cases" onChange={setSizes}
          panels={[
            { id: "list", label: "Case list", defaultSize: 42, minSize: 136, maxSize: 480, collapsible: true, content: (
              <ul className={css.list}>
                {cases.map(([title, from], index) => <li key={title}><button type="button" aria-current={open === index || undefined} onClick={() => setOpen(index)}><span>{title}</span><small>{from}</small></button></li>)}
              </ul>
            ) },
            { id: "case", label: "Case", defaultSize: 58, minSize: 140, content: (
              <article className={css.case}><h3>{cases[open][0]}</h3><small>{cases[open][1]}</small><p>{cases[open][2]}</p></article>
            ) }
          ]}
        />
      </div>
      <p className={css.hint}>{sizes.length ? `Split ${shares(sizes)}. ` : ""}Drag the divider, use the arrow keys, or press Enter to {sizes[0] === 0 ? "show" : "hide"} the list.</p>
    </div>
  );
}
