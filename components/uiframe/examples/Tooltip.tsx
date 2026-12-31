"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArchiveIcon, Copy01Icon, Download01Icon, HelpCircleIcon, Share08Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { glyph, VisuallyHidden } from "../core";
import { Tooltip } from "../Tooltip";
import css from "./Tooltip.module.css";

const tools = [
  { name: "Copy link", keys: "⌘ L", icon: Copy01Icon }, { name: "Share", keys: "S", icon: Share08Icon },
  { name: "Export as CSV", keys: "E", icon: Download01Icon }, { name: "Archive", keys: "A", icon: ArchiveIcon }
];

export default function TooltipDemo() {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div className={css.stage}>
      <div className={css.bar} role="group" aria-label="Record actions">
        {tools.map(tool => {
          // A press closes the tooltip, so the button itself confirms; the tooltip follows when it is open or opened next.
          const done = copied && tool.name === "Copy link";
          return (
            <Tooltip key={tool.name} content={done ? "Copied to the clipboard" : tool.name} shortcut={done ? undefined : tool.keys}>
              <Button variant="ghost" iconOnly aria-label={tool.name} data-done={done || undefined} onClick={tool.name === "Copy link" ? () => setCopied(true) : undefined}>
                <HugeiconsIcon icon={done ? Tick02Icon : tool.icon} {...glyph} />
              </Button>
            </Tooltip>
          );
        })}
        <VisuallyHidden role="status">{copied ? "Link copied to the clipboard" : ""}</VisuallyHidden>
      </div>
      <p className={css.fact}>
        Storage used: 32 GB
        <Tooltip content="Counts files, media and backups. Deleted files stop counting after 30 days.">
          <span tabIndex={0} role="img" aria-label="What counts as storage" className={css.help}><HugeiconsIcon icon={HelpCircleIcon} {...glyph} size={16} /></span>
        </Tooltip>
      </p>
      <div className={css.sides}>
        {(["left", "top", "bottom", "right"] as const).map(side => (
          <Tooltip key={side} side={side} content={side === "bottom" ? "Longer help wraps at a comfortable width instead of running across the page." : `Opens on the ${side}`}>
            <Button variant="secondary" size="sm">{side[0].toUpperCase() + side.slice(1)}</Button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}
