"use client";

import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon, Archive02Icon, Copy01Icon, Delete02Icon, Link01Icon, MailReply01Icon, MailReplyAll01Icon, PinIcon, Remove01Icon, SentIcon, Tick02Icon
} from "@hugeicons/core-free-icons";
import { ButtonGroup } from "../ButtonGroup";
import css from "./ButtonGroup.module.css";

const icon = (mark: typeof SentIcon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;

export default function ButtonGroupDemo() {
  const [shared, setShared] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [note, setNote] = useState("");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function share() {
    setShared(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShared(false), 1800);
  }
  const zoomItems = [
    { id: "out", label: "Zoom out", icon: icon(Remove01Icon), iconOnly: true, disabled: zoom <= 50, onSelect: () => setZoom(now => now - 25) },
    { id: "reset", label: "Reset zoom", content: `${zoom}%`, onSelect: () => setZoom(100) },
    { id: "in", label: "Zoom in", icon: icon(Add01Icon), iconOnly: true, disabled: zoom >= 200, onSelect: () => setZoom(now => now + 25) }
  ];
  return (
    <div className={css.wrap}>
      <ButtonGroup
        label="Document actions"
        items={[
          { id: "share", label: shared ? "Shared" : "Share", reserve: ["Share", "Shared"], icon: icon(shared ? Tick02Icon : Link01Icon), onSelect: share },
          { id: "duplicate", label: "Duplicate", icon: icon(Copy01Icon), onSelect: () => setNote("A copy was made") },
          { id: "archive", label: "Archive", icon: icon(Archive02Icon), onSelect: () => setNote("Moved to the archive") }
        ]}
        menu={{
          label: "More document actions",
          items: [
            { label: "Pin to sidebar", icon: icon(PinIcon), onSelect: () => setNote("Pinned to the sidebar") },
            { type: "separator" },
            { label: "Delete document", icon: icon(Delete02Icon), destructive: true, onSelect: () => setNote("Delete chosen") }
          ]
        }}
      />
      <ButtonGroup
        variant="solid" label="Reply to message"
        items={[
          { id: "reply", label: "Reply", icon: icon(MailReply01Icon), onSelect: () => setNote("Replying to Ines") },
          { id: "all", label: "Reply all", icon: icon(MailReplyAll01Icon), onSelect: () => setNote("Replying to 4 people") },
          { id: "forward", label: "Forward", icon: icon(SentIcon), onSelect: () => setNote("Choose who to forward to") }
        ]}
      />
      <div className={css.row}>
        <ButtonGroup size="sm" label="Zoom" items={zoomItems} />
        <ButtonGroup size="sm" orientation="vertical" label="Map zoom" items={[zoomItems[2], zoomItems[0]]} />
        <ButtonGroup size="sm" disabled label="History" items={[{ id: "undo", label: "Undo" }, { id: "redo", label: "Redo" }]} />
      </div>
      <p className={css.note} role="status">{note}</p>
    </div>
  );
}
