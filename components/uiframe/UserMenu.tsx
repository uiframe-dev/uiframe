/* UIFrame. MIT licence. */
"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, ComputerIcon, Logout03Icon, Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { Avatar } from "./Avatar";
import { DropdownMenuPanel, type DropdownMenuItem } from "./DropdownMenuPanel";
import { StatusDot } from "./StatusDot";
import { Tooltip } from "./Tooltip";
import { cx, glyph, mergeRefs, useControllable, useMediaQuery, type Align } from "./core";
import css from "./UserMenu.module.css";

export type UserMenuTheme = "light" | "dark" | "system";
export type UserMenuStatus = "online" | "busy" | "away";
export type UserMenuUser = { name: string; email: string; avatar?: string; /** A short tag such as a plan or role. */ plan?: string };

export type UserMenuProps = {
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

const themes = [
  { value: "light", label: "Light", mark: <HugeiconsIcon icon={Sun03Icon} {...glyph} /> },
  { value: "dark", label: "Dark", mark: <HugeiconsIcon icon={Moon02Icon} {...glyph} /> },
  { value: "system", label: "Match system", mark: <HugeiconsIcon icon={ComputerIcon} {...glyph} /> }
] as const;
const statuses = [
  { value: "online", label: "Online", mark: <StatusDot status="online" labelHidden pulse={false} /> },
  { value: "busy", label: "Busy", mark: <StatusDot status="busy" labelHidden pulse={false} /> },
  { value: "away", label: "Away", mark: <StatusDot status="away" labelHidden pulse={false} /> }
] as const;

/** Account, preferences and sign out behind the avatar. Rises as a bottom sheet on phones. */
export function UserMenu({
  user, items = [], showName = false, theme, defaultTheme, onThemeChange, status, defaultStatus, onStatusChange,
  onSignOut, signOutLabel = "Sign out", open, defaultOpen = false, onOpenChange, align = "end", className, ref
}: UserMenuProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const phone = useMediaQuery("(max-width: 639px)");
  const [shown, setShown] = useControllable(open, defaultOpen, onOpenChange);
  const [look, setLook] = useControllable(theme, defaultTheme ?? "system", onThemeChange);
  const [presence, setPresence] = useControllable(status, defaultStatus ?? "online", onStatusChange);
  const [focus, setFocus] = useState<"first" | "last" | "panel">("first");
  const [leaving, setLeaving] = useState(false);
  const themed = !!(theme || defaultTheme || onThemeChange), present = !!(status || defaultStatus || onStatusChange);
  const presenceLabel = statuses.find(option => option.value === presence)!.label;

  async function signOut() {
    const work = onSignOut?.();
    if (!work) { setShown(false); return; }
    setLeaving(true);
    // A failed sign out is the app's to report. The menu only stops waiting.
    try { await work; } catch { /* reported by the app */ } finally { setLeaving(false); setShown(false); }
  }

  const rows: DropdownMenuItem[] = [
    { type: "custom", id: "identity", content: (
      <div className={css.identity}>
        <Avatar decorative name={user.name} src={user.avatar} status={present ? presence : undefined} />
        <span className={css.who}>
          <span className={css.line}>
            <span className={css.name} title={user.name}>{user.name}</span>
            {user.plan && <span className={css.plan}>{user.plan}</span>}
          </span>
          <span className={css.email} title={user.email}>{user.email}</span>
        </span>
      </div>
    ) },
    { type: "separator" },
    ...items,
    ...(items.length && (themed || present) ? [{ type: "separator" } as const] : []),
    ...(present ? [{ type: "custom", id: "status", content: <Switch label="Status" value={presence} options={statuses} onChange={setPresence} /> } as const] : []),
    ...(themed ? [{ type: "custom", id: "theme", content: <Switch label="Theme" value={look} options={themes} onChange={setLook} /> } as const] : []),
    ...(onSignOut ? [
      ...(items.length || themed || present ? [{ type: "separator" } as const] : []),
      { id: "sign-out", label: leaving ? "Signing out" : signOutLabel, icon: <HugeiconsIcon icon={Logout03Icon} {...glyph} />, busy: leaving, keepOpen: true, onSelect: signOut } as const
    ] : [])
  ];

  return (
    <>
      <button
        ref={mergeRefs(trigger, ref)} type="button" className={cx(css.trigger, showName && css.named, className)}
        aria-label={`Account menu, ${user.name}${present ? ", " + presenceLabel : ""}`}
        aria-haspopup="menu" aria-expanded={shown} aria-controls={shown ? id : undefined}
        onClick={event => { setFocus(event.detail === 0 ? "first" : "panel"); setShown(!shown); }}
        onKeyDown={event => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          setFocus(event.key === "ArrowUp" ? "last" : "first");
          setShown(true);
        }}
      >
        <Avatar decorative name={user.name} src={user.avatar} status={present ? presence : undefined} className={css.face} />
        {showName && <span className={css.label}>{user.name}</span>}
        {showName && <HugeiconsIcon icon={ArrowDown01Icon} {...glyph} className={css.chevron} />}
      </button>
      <DropdownMenuPanel
        id={id} open={shown} onClose={() => setShown(false)} anchor={trigger} items={rows} label={`Account menu, ${user.name}`}
        focus={focus} placement={{ side: "bottom", align, gap: 8 }} presentation={phone ? "sheet" : "popover"} className={css.menu}
      />
    </>
  );
}

/** A choice on one menu line. Up and down pass over it, left and right change it. */
function Switch<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { value: T; label: string; mark: ReactNode }[]; onChange: (value: T) => void;
}) {
  const group = useRef<HTMLDivElement>(null);
  const index = Math.max(0, options.findIndex(option => option.value === value));
  function choose(next: number) {
    const at = (next + options.length) % options.length;
    group.current?.querySelectorAll<HTMLElement>("button")[at]?.focus({ preventScroll: true });
    onChange(options[at].value);
  }
  function onKeyDown(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    choose(index + step);
  }
  return (
    <div className={css.setting} data-menu-surface="">
      <span aria-hidden="true">{label}</span>
      <span className={css.current} aria-hidden="true">{options[index].label}</span>
      <div ref={group} role="group" aria-label={label} className={css.options} onKeyDown={onKeyDown}>
        <span className={css.thumb} style={{ translate: `${index * 100}%` }} aria-hidden="true" />
        {options.map((option, at) => (
          <Tooltip key={option.value} content={option.label}>
            <button
              type="button" role="menuitemradio" aria-checked={at === index} aria-label={option.label}
              tabIndex={-1} data-menu-row={at === index ? "" : undefined} className={css.option} onClick={() => choose(at)}
            >
              {option.mark}
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

export default UserMenu;
