"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "../Button";
import { CtaSection } from "../CtaSection";
import { Segmented } from "../Field";
import css from "./CtaSection.module.css";

const team = [{ name: "Dana Reyes" }, { name: "Omar Lindqvist" }, { name: "Mina Sato" }];
const wait = () => new Promise(resolve => setTimeout(resolve, 1000));

export default function CtaSectionDemo() {
  const [variant, setVariant] = useState("centered");
  const [dismissed, setDismissed] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const was = useRef(dismissed);

  // Dismissing and restoring each remove the button that was pressed, so focus moves to what took its place.
  useEffect(() => {
    if (was.current === dismissed) return;
    was.current = dismissed;
    slot.current?.querySelector("button")?.focus();
  }, [dismissed]);

  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={variant} onChange={setVariant}
          options={[{ value: "centered", label: "Centered" }, { value: "split", label: "Split" }, { value: "banner", label: "Banner" }]} />
      </div>
      {variant === "centered" && (
        <div className={css.frame}>
          <CtaSection title="Keep every customer record in one place" description="Start with an empty workspace or bring a spreadsheet. You can change your mind later."
            primaryAction={{ label: "Create a workspace", onClick: wait }} secondaryAction={{ label: "See how it works", onClick: () => setVariant("split") }}
            people={team} peopleLabel="Teammates to invite" note="Bring your team along. Preview only, nothing is created." />
        </div>
      )}
      {variant === "split" && (
        <div className={css.frame}>
          <CtaSection variant="split" title="From spreadsheet to workspace" description="Import what you have, check it, then share it."
            points={["Match columns before anything is saved", "Undo an import in one step", "Invite people when it looks right"]}
            checklist={{ title: "Studio workspace", steps: ["Create the workspace", "Import customers", "Invite the team"], people: team }}
            primaryAction={{ label: "Start an import", onClick: wait }} />
        </div>
      )}
      {variant === "banner" && <div ref={slot} className={css.bare}>{dismissed
        ? <div className={css.again}><Button variant="secondary" size="sm" onClick={() => setDismissed(false)}>Show the banner again</Button></div>
        : <CtaSection variant="banner" title="Saved views are here" description="Keep a filter and come back to it."
            primaryAction={{ label: "Try it", onClick: wait }} onDismiss={() => setDismissed(true)} />}</div>}
    </div>
  );
}
