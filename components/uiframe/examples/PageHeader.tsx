"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Archive02Icon, Calendar03Icon, Link02Icon, Notification02Icon, Share08Icon } from "@hugeicons/core-free-icons";
import { Avatar } from "../Avatar";
import { AvatarGroup } from "../AvatarGroup";
import { Badge } from "../Badge";
import { Checkbox } from "../Checkbox";
import { PageHeader } from "../PageHeader";
import { Toast } from "../Toast";
import { glyph, VisuallyHidden } from "../core";
import css from "./PageHeader.module.css";

type Task = { id: string; title: string; owner: string; state: "Open" | "In review" | "Done" };
type Result = { title: string; description?: string; tone?: "success" | "info" | "error" };
const start: Task[] = [
  { id: "INT-31", title: "Agree on the fields every new client must fill in", owner: "Mina Sato", state: "Done" },
  { id: "INT-32", title: "Shorten the address step", owner: "Omar Lindqvist", state: "In review" },
  { id: "INT-33", title: "Write the reminder email for unfinished forms", owner: "Dana Reyes", state: "Open" },
  { id: "INT-34", title: "Check the form with a screen reader", owner: "Mina Sato", state: "Open" },
  { id: "INT-35", title: "Move old answers to the new fields", owner: "Omar Lindqvist", state: "Open" },
  { id: "INT-36", title: "Add a printable summary", owner: "Dana Reyes", state: "Open" },
  { id: "INT-37", title: "Decide how long unfinished forms are kept", owner: "Mina Sato", state: "In review" },
  { id: "INT-38", title: "Train the front desk on the new flow", owner: "Dana Reyes", state: "Open" },
  { id: "INT-39", title: "Set up a weekly completion report", owner: "Omar Lindqvist", state: "Open" }
];
const tones = { Open: "neutral", "In review": "amber", Done: "green" } as const;
const notes = [
  ["Dana Reyes", "The short address step tested well with four clients. We keep it."],
  ["Mina Sato", "Field list is agreed. Birth date is now optional."]
];

export default function PageHeaderDemo() {
  const [tab, setTab] = useState("tasks");
  const [tasks, setTasks] = useState(start);
  const [following, setFollowing] = useState(true);
  const [archived, setArchived] = useState(false);
  const [told, setTold] = useState(false);
  const [result, setResult] = useState<Result>({ title: "" });
  // Every action reports here: seen at the edge of the window and read out as a status.
  const tell = (title: string, more?: Omit<Result, "title">) => { setResult({ title, ...more }); setTold(true); };
  const visit = (label: string) => () => tell(`${label} opens here in your app`, { tone: "info" });
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      tell("Link copied");
    } catch {
      tell("Link not copied", { tone: "error", description: "Copy it from the address bar instead." });
    }
  }
  const open = tasks.filter(task => task.state !== "Done").length;
  const settle = (id: string, done: boolean) => setTasks(list => list.map(task => task.id === id ? { ...task, state: done ? "Done" : "Open" } : task));
  return (
    <div className={css.stage}>
      <PageHeader level={2} title="Client intake redesign"
        breadcrumbs={[{ label: "Fieldbook", onSelect: visit("Fieldbook") }, { label: "Projects", onSelect: visit("Projects") }]}
        status={archived ? { label: "Archived" } : { label: "On track", tone: "green" }}
        description="A shorter intake form, so new clients finish it before their first visit."
        meta={<>
          <span className={css.fact}><AvatarGroup size="sm" label="Project members" members={[{ name: "Dana Reyes" }, { name: "Mina Sato" }, { name: "Omar Lindqvist" }]} />Led by Dana Reyes</span>
          <span className={css.fact}><HugeiconsIcon icon={Calendar03Icon} {...glyph} size={14} />Due 14 March</span>
        </>}
        primary={{
          id: "new", label: "New task", icon: <HugeiconsIcon icon={Add01Icon} {...glyph} />, disabled: archived,
          onSelect: () => {
            setTab("tasks");
            const id = `INT-${40 + tasks.length - start.length}`;
            setTasks([{ id, title: "Untitled task", owner: "Dana Reyes", state: "Open" }, ...tasks]);
            tell(`${id} added`);
          }
        }}
        actions={[
          { id: "follow", label: following ? "Following" : "Follow", pressed: following, icon: <HugeiconsIcon icon={Notification02Icon} {...glyph} />, onSelect: () => { setFollowing(!following); tell(following ? "You no longer follow this project" : "You follow this project"); } },
          { id: "share", label: "Share", icon: <HugeiconsIcon icon={Share08Icon} {...glyph} />, onSelect: () => tell("Shared with the project team") }
        ]}
        menu={[
          { id: "link", label: "Copy link", icon: <HugeiconsIcon icon={Link02Icon} {...glyph} />, onSelect: copyLink },
          { id: "archive", label: archived ? "Restore project" : "Archive project", icon: <HugeiconsIcon icon={Archive02Icon} {...glyph} />, onSelect: () => { setArchived(!archived); tell(archived ? "Project restored" : "Project archived"); } }
        ]}
        tab={tab} onTabChange={setTab}
        tabs={[{ value: "tasks", label: "Tasks", count: open }, { value: "notes", label: "Notes", count: notes.length }, { value: "about", label: "About" }]}
      >
        {tab === "tasks" && (
          <ul className={css.rows}>
            {tasks.map(task => (
              <li key={task.id}>
                <Checkbox label={<VisuallyHidden>Done: {task.title}</VisuallyHidden>} checked={task.state === "Done"} onChange={done => settle(task.id, done)} />
                <span className={css.id}>{task.id}</span>
                <span className={css.name}>{task.title}<small>{task.owner}</small></span>
                <Badge tone={tones[task.state]}>{task.state}</Badge>
              </li>
            ))}
          </ul>
        )}
        {tab === "notes" && (
          <ul className={css.rows}>
            {notes.map(([author, text]) => (
              <li key={author}><Avatar name={author} size="sm" decorative /><span className={css.name}>{text}<small>{author}</small></span></li>
            ))}
          </ul>
        )}
        {tab === "about" && <p className={css.about}>The current form has 34 questions on one page. This project splits it into three short steps and saves answers along the way.</p>}
      </PageHeader>
      <Toast open={told} onOpenChange={setTold} duration={3200} {...result} />
    </div>
  );
}
