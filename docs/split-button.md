# Split button

One default action, with its close variants a chevron away.

- Name: `split-button`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 14, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add split-button
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/split-button.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { SplitButton } from "@/components/uiframe/SplitButton";
```

## Props

```ts
type SplitButtonProps = {
  /** The main action. A new label crossfades in while the width follows. */
  label: string;
  onClick?: () => void;
  /** The alternatives behind the chevron. */
  items: readonly DropdownMenuItem[];
  icon?: ReactNode;
  /** Names the chevron. Defaults to "<label>, more options". */
  menuLabel?: string;
  variant?: "primary" | "secondary";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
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

Runs as it is after `add split-button --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Csv01Icon, Download04Icon, File01Icon, Pdf01Icon, SentIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { SplitButton } from "@/components/uiframe/SplitButton";
import css from "./SplitButton.module.css";

const icon = (mark: typeof SentIcon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;

export default function SplitButtonDemo() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [format, setFormat] = useState("PDF");
  const [note, setNote] = useState("Invoice 1048 is a draft");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  function send() {
    if (sent) return;
    setSending(true);
    timer.current = window.setTimeout(() => {
      setSending(false); setSent(true); setNote("Invoice 1048 was sent to Harbour Studio");
      timer.current = window.setTimeout(() => setSent(false), 2400);
    }, 1200);
  }
  return (
    <div className={css.wrap}>
      <div className={css.row}>
        <SplitButton
          label={sent ? "Sent" : "Send invoice"} icon={icon(sent ? Tick02Icon : SentIcon)} loading={sending} onClick={send} menuLabel="More ways to send"
          items={[
            { label: "Send a test to me", onSelect: () => setNote("A test copy is on its way to you") },
            { label: "Schedule for Monday", description: "Goes out at 09:00", onSelect: () => setNote("Scheduled for Monday, 09:00") },
            { type: "separator" },
            { label: "Mark as sent", onSelect: () => setNote("Marked as sent. No email went out") }
          ]}
        />
        <SplitButton
          variant="secondary" label={`Export ${format}`} icon={icon(Download04Icon)} menuLabel="Choose a format"
          onClick={() => setNote(`Exported as ${format}`)}
          items={[
            { label: "PDF document", icon: icon(Pdf01Icon), onSelect: () => setFormat("PDF") },
            { label: "CSV table", icon: icon(Csv01Icon), onSelect: () => setFormat("CSV") },
            { label: "Plain text", icon: icon(File01Icon), onSelect: () => setFormat("text") }
          ]}
        />
      </div>
      <div className={css.row}>
        <SplitButton variant="secondary" size="sm" label="Approve" items={[{ label: "Approve with a note" }, { label: "Decline", destructive: true }]} />
        <SplitButton size="sm" label="Publish" disabled items={[{ label: "Publish later" }]} />
      </div>
      <p className={css.note} role="status">{note}</p>
    </div>
  );
}
```
