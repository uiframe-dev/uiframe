# Context menu

Actions for one item, opened where you right-click, long press or press Shift F10.

- Name: `context-menu`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 7, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add context-menu
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/context-menu.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ContextMenu } from "@/components/uiframe/ContextMenu";
```

## Props

```ts
type ContextMenuProps = {
  /** Names the target and its menu, such as "Actions for Q3 forecast". */
  label: string;
  items: readonly DropdownMenuItem[];
  children: ReactNode;
  /** Also opens on a plain press. Only for targets with no press action of their own. */
  openOnPress?: boolean;
  /** Set to false when the content already has a focusable element; the keys work from there. */
  focusable?: boolean;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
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
```

## Example

Runs as it is after `add context-menu --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Copy01Icon, Delete02Icon, File01Icon, FolderOpenIcon, Link01Icon, PencilEdit02Icon, PinIcon } from "@hugeicons/core-free-icons";
import { ContextMenu } from "@/components/uiframe/ContextMenu";
import css from "./ContextMenu.module.css";

const icon = (mark: typeof Copy01Icon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;
const files = [
  { name: "Venue contract.pdf", meta: "1.2 MB, edited today" },
  { name: "Guest list.csv", meta: "84 KB, edited yesterday" },
  { name: "Floor plan.png", meta: "3.6 MB, edited 4 June" }
];

export default function ContextMenuDemo() {
  const [pinned, setPinned] = useState<string[]>(["Guest list.csv"]);
  const [gone, setGone] = useState<string[]>([]);
  const [note, setNote] = useState("Press a file, or right-click it. Shift F10 works too.");
  const left = files.filter(file => !gone.includes(file.name));
  const restore = useRef<HTMLButtonElement>(null);
  // A deleted card takes its focus with it. Restore is the next useful place for it.
  // Restoring removes that button in turn, so focus goes back to the first card.
  const grid = useRef<HTMLDivElement>(null);
  const had = useRef(false);
  useEffect(() => {
    if (gone.length > 0) restore.current?.focus({ preventScroll: true });
    else if (had.current) grid.current?.querySelector<HTMLElement>("[role='group']")?.focus({ preventScroll: true });
    had.current = gone.length > 0;
  }, [gone.length]);
  return (
    <div className={css.wrap}>
      <div ref={grid} className={css.grid}>
        {left.map(file => (
          <ContextMenu
            key={file.name} openOnPress label={`Actions for ${file.name}`}
            items={[
              { label: "Open", icon: icon(FolderOpenIcon), onSelect: () => setNote(`Opened ${file.name}`) },
              { label: "Rename", icon: icon(PencilEdit02Icon), onSelect: () => setNote(`Rename ${file.name}`) },
              { label: "Copy link", icon: icon(Link01Icon), shortcut: "⌘L", onSelect: () => setNote(`Link to ${file.name} is ready to share`) },
              { type: "separator" },
              {
                type: "checkbox", label: "Pinned", icon: icon(PinIcon), checked: pinned.includes(file.name), keepOpen: false,
                onChange: on => setPinned(now => on ? [...now, file.name] : now.filter(name => name !== file.name))
              },
              { type: "separator" },
              { label: "Delete file", icon: icon(Delete02Icon), destructive: true, onSelect: () => { setGone(now => [...now, file.name]); setNote(`${file.name} was deleted`); } }
            ]}
          >
            <div className={css.file}>
              <span className={css.sheet} aria-hidden="true"><HugeiconsIcon icon={File01Icon} size={20} strokeWidth={1.6} /></span>
              <span className={css.text}>
                <span className={css.name}>{file.name}</span>
                <span className={css.meta}>{file.meta}</span>
              </span>
              {pinned.includes(file.name) && <span className={css.pin} role="img" aria-label="Pinned">{icon(PinIcon)}</span>}
            </div>
          </ContextMenu>
        ))}
      </div>
      <p className={css.note} role="status">
        {note} {gone.length > 0 && <button ref={restore} type="button" className={css.link} onClick={() => { setGone([]); setNote("All files are back."); }}>Restore</button>}
      </p>
    </div>
  );
}
```
