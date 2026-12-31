"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowRight01Icon, Delete02Icon, MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { glyph } from "../core";
import css from "./Button.module.css";

export default function ButtonDemo() {
  const [phase, setPhase] = useState<"idle" | "saving" | "saved">("idle");
  const [following, setFollowing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function save() {
    setPhase("saving");
    timer.current = setTimeout(() => {
      setPhase("saved");
      timer.current = setTimeout(() => setPhase("idle"), 1800);
    }, 1200);
  }

  return (
    <div className={css.demo}>
      <div className={css.row}>
        <Button loading={phase === "saving"} onClick={save}>{phase === "saved" ? "Saved" : "Save changes"}</Button>
        <Button variant="secondary">Preview</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger"><HugeiconsIcon icon={Delete02Icon} {...glyph} />Delete</Button>
      </div>
      <div className={css.row}>
        <Button size="sm" variant="secondary"><HugeiconsIcon icon={Add01Icon} {...glyph} />Add contact</Button>
        <Button size="md" variant="secondary" aria-pressed={following} onClick={() => setFollowing(!following)}>
          {following ? "Following this project" : "Follow"}
        </Button>
        <Button size="lg">Continue<HugeiconsIcon icon={ArrowRight01Icon} {...glyph} /></Button>
        <Button variant="secondary" iconOnly aria-label="More actions"><HugeiconsIcon icon={MoreHorizontalIcon} {...glyph} /></Button>
      </div>
      <div className={css.row}>
        <Button disabled>Save changes</Button>
        <Button variant="secondary" disabled>Preview</Button>
        <Button variant="ghost" disabled>Cancel</Button>
        <Button variant="danger" disabled>Delete</Button>
      </div>
      <span className={css.said} role="status">{phase === "saving" ? "Saving your changes" : phase === "saved" ? "Your changes are saved" : "Press Save changes to see it work"}</span>
    </div>
  );
}
