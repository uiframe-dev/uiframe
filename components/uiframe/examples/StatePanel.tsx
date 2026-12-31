"use client";

import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon, UserMultipleIcon, WifiDisconnected01Icon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { Segmented } from "../Field";
import { StatePanel, type StatePanelProps } from "../StatePanel";
import css from "./StatePanel.module.css";

const views = [{ value: "first", label: "First visit" }, { value: "none", label: "No results" }, { value: "error", label: "Error" }];

export default function StatePanelDemo() {
  const [view, setView] = useState("first");
  const icon = (shape: typeof Search01Icon) => <HugeiconsIcon icon={shape} size={20} strokeWidth={1.6} aria-hidden />;
  const card = useRef<HTMLDivElement>(null);
  // The pressed button leaves with its state, so focus moves to the panel instead of being lost.
  const go = (next: string) => () => { setView(next); card.current?.focus({ preventScroll: true }); };
  const states: Record<string, StatePanelProps> = {
    first: {
      icon: icon(UserMultipleIcon), tone: "accent", title: "No customers yet",
      description: "Add the first one by hand, or bring in a list you already have. Spreadsheets and contact exports both work.",
      actions: <><Button size="sm" onClick={go("none")}>Add customer</Button><Button size="sm" variant="secondary" onClick={go("error")}>Import a file</Button></>
    },
    none: {
      icon: icon(Search01Icon), title: "No matches for “harbour”", description: "Try a shorter search.",
      actions: <Button size="sm" variant="secondary" onClick={go("first")}>Clear search</Button>
    },
    error: {
      icon: icon(WifiDisconnected01Icon), tone: "danger", live: "assertive", title: "Customers could not be loaded",
      description: "The connection dropped. Nothing was changed.",
      actions: <Button size="sm" variant="secondary" onClick={go("first")}>Try again</Button>
    }
  };
  return (
    <div className={css.demo}>
      <Segmented label="Situation" value={view} onChange={setView} options={views} />
      {/* One panel for every situation, so it moves from state to state instead of being replaced. */}
      <div ref={card} tabIndex={-1} className={css.card}><StatePanel label="Customers" {...states[view]} /></div>
    </div>
  );
}
