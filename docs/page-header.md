# Page header

The top of a record or project page, folding into a compact bar as the content scrolls.

- Name: `page-header`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 20, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add page-header
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/page-header.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { PageHeader } from "@/components/uiframe/PageHeader";
```

## Props

```ts
type PageHeaderProps = {
  title: string;
  /** Parents of this page, outermost first. The page itself is added at the end. */
  breadcrumbs?: readonly PageHeaderCrumb[];
  status?: { label: string; tone?: BadgeTone };
  description?: ReactNode;
  /** Owner, dates and other small facts, in one wrapping row. */
  meta?: ReactNode;
  /** The main action. It stays visible at every width. */
  primary?: Omit<PageHeaderAction, "pressed">;
  /** Secondary actions. They move into the menu when the bar runs out of room. */
  actions?: readonly PageHeaderAction[];
  /** Always in the overflow menu. */
  menu?: readonly DropdownMenuItem[];
  tabs?: readonly Omit<TabsItem, "content">[];
  tab?: string;
  defaultTab?: string;
  onTabChange?: (tab: string) => void;
  /** Heading level of the title. */
  level?: 1 | 2;
  /** Drops the edge and radius, for when the block is the page. */
  flush?: boolean;
  /** Height of the block. Without it the block fills its container, and in a container without a height it grows to the viewport's. */
  height?: number | string;
  /** The page body. It scrolls under the header. */
  children?: ReactNode;
  className?: string;
};

type PageHeaderCrumb = { label: string; href?: string; onSelect?: () => void };

type BadgeTone = "neutral" | "blue" | "green" | "amber" | "red";

type PageHeaderAction = {
  id: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  /** Makes it a toggle. */
  pressed?: boolean;
  disabled?: boolean;
  loading?: boolean;
};

type DropdownMenuItem =
  | DropdownMenuAction | DropdownMenuCheck | DropdownMenuRadio | DropdownMenuSubmenu
  | { type: "separator"; id?: string }
  | { type: "label"; id?: string; label: string }
  /** Anything else inside the menu. Give a focusable row `data-menu-row` to join arrow-key movement and the
   *  highlight, and a line that holds several controls `data-menu-surface` so the highlight covers all of it. */
  | { type: "custom"; id: string; content: ReactNode };

type DropdownMenuAction = RowBase & {
  type?: "action";
  /** A quiet second line under the label. */
  description?: string;
  /** Shown at the end of the row, such as "⌘D". The menu does not bind the key. */
  shortcut?: string;
  /** Renders a link instead of a button. */
  href?: string;
  destructive?: boolean;
  /** Shows a spinner in place of the icon and ignores presses. */
  busy?: boolean;
  /** Leaves the menu open after the press. */
  keepOpen?: boolean;
  onSelect?: () => void;
};

type RowBase = { id?: string; label: string; icon?: ReactNode; disabled?: boolean };

type DropdownMenuCheck = RowBase & {
  type: "checkbox"; checked: boolean; onChange: (checked: boolean) => void; shortcut?: string;
  /** Checkboxes keep the menu open unless this is false. */
  keepOpen?: boolean;
};

type DropdownMenuRadio = {
  type: "radio"; id?: string;
  /** Heading above the options, and the name of the group. */
  label: string;
  value: string; onChange: (value: string) => void; keepOpen?: boolean;
  options: readonly { value: string; label: string; icon?: ReactNode; disabled?: boolean }[];
};

type DropdownMenuSubmenu = RowBase & { type: "submenu"; items: readonly DropdownMenuItem[] };

type TabsItem = {
  value: string;
  label: ReactNode;
  /** The panel. Leave it out on every item to use the strip alone and render the view yourself. */
  content?: ReactNode;
  icon?: ReactNode;
  /** Quiet number after the label. */
  count?: number;
  disabled?: boolean;
};
```

## Example

Runs as it is after `add page-header --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Archive02Icon, Calendar03Icon, Link02Icon, Notification02Icon, Share08Icon } from "@hugeicons/core-free-icons";
import { Avatar } from "@/components/uiframe/Avatar";
import { AvatarGroup } from "@/components/uiframe/AvatarGroup";
import { Badge } from "@/components/uiframe/Badge";
import { Checkbox } from "@/components/uiframe/Checkbox";
import { PageHeader } from "@/components/uiframe/PageHeader";
import { Toast } from "@/components/uiframe/Toast";
import { glyph, VisuallyHidden } from "@/components/uiframe/core";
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
```
