"use client";

import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Key01Icon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { HoldToConfirm } from "../HoldToConfirm";
import css from "./HoldToConfirm.module.css";

export default function HoldToConfirmDemo() {
  const [deleted, setDeleted] = useState(false);
  const [holding, setHolding] = useState(false);
  const [rotated, setRotated] = useState(false);
  // Undo goes away once pressed, so it hands focus back to the button it restores.
  const remove = useRef<HTMLButtonElement>(null);
  const replace = useRef<HTMLButtonElement>(null);
  return (
    <div className={css.card}>
      <div className={css.row}>
        <div className={css.text}>
          <span className={css.title}>Delete Riverside project</span>
          <span className={css.note}>{deleted ? "Deleted. You can restore it for 30 days." : holding ? "Keep holding" : "38 tasks and 12 files go with it."}</span>
        </div>
        <div className={css.actions}>
          <HoldToConfirm ref={remove} label="Hold to delete" confirmedLabel="Deleted" confirmed={deleted} onConfirmedChange={setDeleted} onConfirm={() => {}} onHoldChange={setHolding} />
          {deleted && <Button variant="ghost" onClick={() => { setDeleted(false); remove.current?.focus({ preventScroll: true }); }}>Undo</Button>}
        </div>
      </div>
      <div className={css.row}>
        <div className={css.text}>
          <span className={css.title}>Replace the signing key</span>
          <span className={css.note}>{rotated ? "The new key is active." : "Apps with the old key stop working."}</span>
        </div>
        <div className={css.actions}>
          <HoldToConfirm
            ref={replace} tone="neutral" duration={800} label="Hold to replace" confirmedLabel="Replaced" confirmed={rotated} onConfirmedChange={setRotated} onConfirm={() => {}}
            icon={<HugeiconsIcon icon={Key01Icon} size={16} strokeWidth={1.6} />}
          />
          {rotated && <Button variant="ghost" onClick={() => { setRotated(false); replace.current?.focus({ preventScroll: true }); }}>Undo</Button>}
        </div>
      </div>
    </div>
  );
}
