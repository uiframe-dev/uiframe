/* UIFrame. MIT licence. */
"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type HTMLAttributes, type ReactNode } from "react";
import { cx, VisuallyHidden } from "./core";
import css from "./Kbd.module.css";

export type KbdPlatform = "mac" | "pc";

export type KbdProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** A shortcut, as "mod+shift+p" or ["mod", "enter"]. "mod" is Command on Apple devices and Ctrl elsewhere. */
  keys?: string | readonly string[];
  /** One custom cap, used when `keys` is not set. */
  children?: ReactNode;
  size?: "sm" | "md" | "lg";
  platform?: "auto" | KbdPlatform;
  /** Caps go down while their key is held anywhere on the page. */
  listen?: boolean;
  /** Holds every cap down, for example while the same action runs from a click. */
  pressed?: boolean;
  /** Runs when the exact shortcut is pressed while `listen` is on. The browser's own action is prevented. */
  onTrigger?: (event: KeyboardEvent) => void;
};

const still = () => () => {};
const detect = (): KbdPlatform => /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent) ? "mac" : "pc";

/** Resolves "auto" to the reader's platform. The server draws Apple symbols and hydration corrects them. */
export function useKbdPlatform(platform: "auto" | KbdPlatform = "auto"): KbdPlatform {
  const found = useSyncExternalStore<KbdPlatform>(still, detect, () => "mac");
  return platform === "auto" ? found : platform;
}

const aliases: Record<string, string> = {
  cmd: "meta", command: "meta", win: "meta", control: "ctrl", option: "alt", opt: "alt", return: "enter",
  escape: "esc", del: "delete", spacebar: "space", " ": "space", plus: "+",
  arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right"
};
const modifiers = ["meta", "ctrl", "alt", "shift"];
/** Modifiers stand in the order the system itself prints them: Control, Option, Shift, Command on a Mac. */
const printed: Record<KbdPlatform, readonly string[]> = { mac: ["ctrl", "alt", "shift", "meta"], pc: ["meta", "ctrl", "alt", "shift"] };

/** [what the cap shows, what a screen reader says] per platform. */
const caps: Record<string, { mac: [string, string]; pc: [string, string] }> = {
  meta: { mac: ["⌘", "Command"], pc: ["Win", "Windows"] },
  ctrl: { mac: ["⌃", "Control"], pc: ["Ctrl", "Control"] },
  alt: { mac: ["⌥", "Option"], pc: ["Alt", "Alt"] },
  shift: { mac: ["⇧", "Shift"], pc: ["Shift", "Shift"] },
  enter: { mac: ["↵", "Return"], pc: ["Enter", "Enter"] },
  esc: { mac: ["Esc", "Escape"], pc: ["Esc", "Escape"] },
  tab: { mac: ["⇥", "Tab"], pc: ["Tab", "Tab"] },
  backspace: { mac: ["⌫", "Delete"], pc: ["Backspace", "Backspace"] },
  delete: { mac: ["⌦", "Forward delete"], pc: ["Del", "Delete"] },
  capslock: { mac: ["⇪", "Caps lock"], pc: ["Caps", "Caps lock"] },
  space: { mac: ["Space", "Space"], pc: ["Space", "Space"] },
  up: { mac: ["↑", "Up arrow"], pc: ["↑", "Up arrow"] },
  down: { mac: ["↓", "Down arrow"], pc: ["↓", "Down arrow"] },
  left: { mac: ["←", "Left arrow"], pc: ["←", "Left arrow"] },
  right: { mac: ["→", "Right arrow"], pc: ["→", "Right arrow"] },
  pageup: { mac: ["⇞", "Page up"], pc: ["PgUp", "Page up"] },
  pagedown: { mac: ["⇟", "Page down"], pc: ["PgDn", "Page down"] },
  home: { mac: ["↖", "Home"], pc: ["Home", "Home"] },
  end: { mac: ["↘", "End"], pc: ["End", "End"] }
};

function parse(keys: string | readonly string[], platform: KbdPlatform): string[] {
  const parts = typeof keys !== "string" ? keys : keys === "+" ? ["+"] : keys.split("+").filter(Boolean);
  const names = parts.map(part => {
    const name = part.length > 1 ? part.trim().toLowerCase() : part.toLowerCase();
    return name === "mod" ? (platform === "mac" ? "meta" : "ctrl") : aliases[name] ?? name;
  });
  return [...printed[platform].filter(name => names.includes(name)), ...names.filter(name => !modifiers.includes(name))];
}

/** The names a physical press answers to. The code covers Option on a Mac, which types a different character. */
function namesOf(event: KeyboardEvent): string[] {
  const key = event.key.toLowerCase();
  const physical = /^(?:Key|Digit)(.)$/.exec(event.code)?.[1].toLowerCase();
  const name = aliases[key] ?? key;
  return physical && event.altKey ? [name, physical] : [name];
}

function typing(event: KeyboardEvent): boolean {
  const node = event.target;
  return node instanceof HTMLElement && (node.isContentEditable || node.matches("input, textarea, select"));
}

export function Kbd({
  keys, children, size = "md", platform = "auto", listen = false, pressed = false, onTrigger, className, ...rest
}: KbdProps) {
  const system = useKbdPlatform(platform);
  const names = keys !== undefined ? parse(keys, system) : typeof children === "string" ? parse([children], system) : [];
  const combo = names.join(" ");
  const [held, setHeld] = useState<readonly string[]>([]);
  const run = useRef(onTrigger);
  run.current = onTrigger;

  useEffect(() => {
    if (!listen || !combo) return;
    const wanted = combo.split(" ");
    const main = wanted.filter(name => !modifiers.includes(name));
    let lift = 0;
    const down = (event: KeyboardEvent) => {
      if (typing(event) && !event.metaKey && !event.ctrlKey) return;
      const hit = namesOf(event).find(name => wanted.includes(name));
      if (!hit) return;
      setHeld(old => old.includes(hit) ? old : [...old, hit]);
      if (event.metaKey && !modifiers.includes(hit)) {
        // macOS never reports the release of a key held together with Command, so these caps lift by themselves.
        window.clearTimeout(lift);
        lift = window.setTimeout(() => setHeld(old => old.filter(name => modifiers.includes(name))), 170);
      }
      if (event.repeat || !run.current || !main.includes(hit)) return;
      const active = { meta: event.metaKey, ctrl: event.ctrlKey, alt: event.altKey, shift: event.shiftKey };
      const exact = Object.entries(active).every(([name, on]) =>
        on === wanted.includes(name) || (name === "shift" && on && /^[^\p{L}\p{N}]$/u.test(hit)));
      if (!exact) return;
      event.preventDefault();
      run.current(event);
    };
    const up = (event: KeyboardEvent) => {
      const names = namesOf(event);
      setHeld(old => names.includes("meta") ? [] : old.filter(name => !names.includes(name)));
    };
    const drop = () => setHeld([]);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    document.addEventListener("visibilitychange", drop);
    return () => {
      window.clearTimeout(lift);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", drop);
      document.removeEventListener("visibilitychange", drop);
      setHeld([]);
    };
  }, [listen, combo]);

  const isDown = (name: string) => pressed || (listen && held.includes(name)) || undefined;

  if (keys === undefined) {
    return <kbd {...rest} className={cx(css.row, css[size], css.cap, className)} data-down={isDown(names[0] ?? "")}>{children}</kbd>;
  }
  return (
    <kbd {...rest} className={cx(css.row, css[size], className)}>
      {names.map((name, index) => {
        const [face, spoken] = caps[name]?.[system] ?? [name.toUpperCase(), name.toUpperCase()];
        return (
          <kbd key={index} className={css.cap} data-down={isDown(name)}>
            {face === spoken ? face : <><span aria-hidden="true">{face}</span><VisuallyHidden>{spoken}</VisuallyHidden></>}
            {index < names.length - 1 && <VisuallyHidden> </VisuallyHidden>}
          </kbd>
        );
      })}
    </kbd>
  );
}

export default Kbd;
