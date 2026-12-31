"use client";

import { useState } from "react";
import { EmptyStates, emptyStatesScenes, type EmptyStatesScene } from "../EmptyStates";

const resolved: Record<string, EmptyStatesScene["resolved"]> = {
  "no-results": { title: "18 matching records", description: "Filters cleared. Results from every status are shown.", action: "Restore filters" },
  offline: { title: "Back online", description: "Two saved edits have been synced.", action: "Go offline" },
  "caught-up": { title: "Still all caught up", description: "Checked just now. Nothing new.", action: "Check again" },
  "not-found": { title: "Found in the archive", description: "“Spring intake list” was archived last month.", action: "Show the broken link" }
};
const scenes = emptyStatesScenes.map(scene => ({ ...scene, resolved: resolved[scene.id] }));

export default function EmptyStatesDemo() {
  const [scene, setScene] = useState("no-results");
  return (
    <EmptyStates scenes={scenes} value={scene} onChange={setScene}
      onAction={(id, done) => id === "no-results" || (done && id !== "caught-up")
        ? undefined
        : new Promise(resolve => setTimeout(resolve, 900))} />
  );
}
