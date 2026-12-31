# User menu

Account links, status, theme and sign out behind the avatar, as a bottom sheet on phones.

- Name: `user-menu`
- Tier: free, MIT licence
- Category: Actions, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 14, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add user-menu
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/user-menu.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { UserMenu } from "@/components/uiframe/UserMenu";
```

## Props

```ts
type UserMenuProps = {
  user: UserMenuUser;
  /** Account destinations. Three or four read best. */
  items?: readonly DropdownMenuItem[];
  /** Shows the name beside the avatar. Phones always show the avatar alone. */
  showName?: boolean;
  /** Pass a theme, a default or a handler to show the switch. Applying the choice is up to the app. */
  theme?: UserMenuTheme;
  defaultTheme?: UserMenuTheme;
  onThemeChange?: (theme: UserMenuTheme) => void;
  /** Pass a status, a default or a handler to show presence. */
  status?: UserMenuStatus;
  defaultStatus?: UserMenuStatus;
  onStatusChange?: (status: UserMenuStatus) => void;
  /** Return a promise to keep the menu open with a spinner until it settles. */
  onSignOut?: () => void | Promise<unknown>;
  signOutLabel?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: Align;
  className?: string;
  ref?: Ref<HTMLButtonElement>;
};

type UserMenuUser = { name: string; email: string; avatar?: string; /** A short tag such as a plan or role. */ plan?: string };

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

type UserMenuTheme = "light" | "dark" | "system";

type UserMenuStatus = "online" | "busy" | "away";

type Align = "start" | "center" | "end";
```

## Example

Runs as it is after `add user-menu --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CreditCardIcon, HelpCircleIcon, Settings01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/uiframe/Button";
import { UserMenu } from "@/components/uiframe/UserMenu";
import css from "./UserMenu.module.css";

const icon = (mark: typeof UserIcon) => <HugeiconsIcon icon={mark} size={16} strokeWidth={1.6} />;

export default function UserMenuDemo() {
  const [note, setNote] = useState("Open the account menu on the right.");
  const [signedIn, setSignedIn] = useState(true);
  const signIn = useRef<HTMLButtonElement>(null);
  const account = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  // The control that had focus is replaced on sign out and sign in, so focus follows to its successor.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (signedIn ? account : signIn).current?.focus({ preventScroll: true });
  }, [signedIn]);
  return (
    <div className={css.app}>
      <div className={css.bar}>
        <span className={css.brand}>Harbour</span>
        {signedIn ? (
          <UserMenu
            ref={account} showName user={{ name: "Mira Solberg", email: "mira.solberg@example.com", plan: "Team" }}
            defaultTheme="system" defaultStatus="online"
            onThemeChange={theme => setNote(`Theme set to ${theme}`)} onStatusChange={status => setNote(`Status set to ${status}`)}
            items={[
              { label: "Profile", icon: icon(UserIcon), onSelect: () => setNote("Profile opened") },
              { label: "Settings", icon: icon(Settings01Icon), shortcut: "⌘,", onSelect: () => setNote("Settings opened") },
              { label: "Billing", icon: icon(CreditCardIcon), onSelect: () => setNote("Billing opened") },
              { label: "Help", icon: icon(HelpCircleIcon), shortcut: "?", onSelect: () => setNote("Help opened") }
            ]}
            onSignOut={() => new Promise<void>(done => setTimeout(() => { moved.current = true; setSignedIn(false); setNote("You are signed out."); done(); }, 1200))}
          />
        ) : <Button ref={signIn} onClick={() => { moved.current = true; setSignedIn(true); setNote("Welcome back."); }}>Sign in</Button>}
      </div>
      <p className={css.note} role="status">{note}</p>
    </div>
  );
}
```
