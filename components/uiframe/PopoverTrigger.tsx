/* UIFrame. MIT licence. */
"use client";

import { cloneElement, useMemo, type HTMLAttributes, type ReactElement, type Ref } from "react";
import { mergeRefs } from "./core";

export type PopoverTriggerProps = Omit<HTMLAttributes<HTMLElement>, "children"> & {
  /** One element that takes a ref and DOM props, such as a Button. */
  children: ReactElement;
  ref?: Ref<HTMLElement>;
};

type Handler = (...args: unknown[]) => void;

/** Gives layer behaviour to the caller's own control without wrapping it: handlers run after the control's own
 *  (and are skipped when it prevents default), descriptions add up, refs are shared. */
export function PopoverTrigger({ children, ref, ...props }: PopoverTriggerProps) {
  const own = children.props as Record<string, unknown> & { ref?: Ref<HTMLElement> };
  const merged = useMemo(() => mergeRefs(ref, own.ref), [ref, own.ref]);
  const next: Record<string, unknown> = { ...props };
  for (const [name, value] of Object.entries(props)) {
    const theirs = own[name];
    if (typeof value === "function" && typeof theirs === "function") {
      next[name] = (...args: unknown[]) => {
        (theirs as Handler)(...args);
        if (!(args[0] as { defaultPrevented?: boolean } | undefined)?.defaultPrevented) (value as Handler)(...args);
      };
    } else if (value === undefined) delete next[name];
  }
  const described = [own["aria-describedby"], props["aria-describedby"]].filter(Boolean).join(" ");
  if (described) next["aria-describedby"] = described;
  return cloneElement(children as ReactElement<Record<string, unknown>>, { ...next, ref: merged });
}

export default PopoverTrigger;
