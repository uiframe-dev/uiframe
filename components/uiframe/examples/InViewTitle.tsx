"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Segmented } from "../Field";
import { InViewTitle, type InViewTitleVariant } from "../InViewTitle";
import css from "./InViewTitle.module.css";

const variants = [
  { value: "blur", label: "Blur" }, { value: "word", label: "Word" }, { value: "line", label: "Line" },
  { value: "tracking", label: "Space" }, { value: "wipe", label: "Wipe" }
];

export default function InViewTitleDemo() {
  const [variant, setVariant] = useState("blur");
  const [round, setRound] = useState(0);
  return (
    <div className={css.demo}>
      <Segmented label="Reveal style" value={variant} onChange={setVariant} options={variants} />
      <div className={css.stage}>
        <InViewTitle key={variant + round} variant={variant as InViewTitleVariant} as="h3" className={css.title}
          text="Find the invoice before the call ends" lines={["Find the invoice", "before the call ends"]} />
        <p className={css.copy}>Plays once, when the title is scrolled into view.</p>
      </div>
      <Button variant="secondary" size="sm" onClick={() => setRound(round + 1)}>Play again</Button>
    </div>
  );
}
