# Call to action

A closing invitation with one main action, centered, beside a visual or as a slim banner.

- Name: `cta-section`
- Tier: free, MIT licence
- Category: Blocks, block
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 14, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add cta-section
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/cta-section.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { CtaSection } from "@/components/uiframe/CtaSection";
```

## Props

```ts
type CtaSectionProps = {
  variant?: CtaSectionVariant;
  title?: ReactNode;
  description?: ReactNode;
  primaryAction?: CtaSectionActionConfig;
  secondaryAction?: CtaSectionActionConfig;
  /** One quiet line under the actions of the centered layout, e.g. what happens next. */
  note?: ReactNode;
  /** Faces beside the note, such as the teammates who are already in the workspace. */
  people?: readonly AvatarGroupMember[];
  /** Accessible name of the faces. */
  peopleLabel?: string;
  /** Short reasons listed in the split layout. */
  points?: readonly string[];
  checklist?: CtaSectionChecklist;
  /** Replaces the checklist card in the split layout. */
  media?: ReactNode;
  /** Gives the banner a dismiss button. Called after the banner has closed its gap. */
  onDismiss?: () => void;
  className?: string;
};

type CtaSectionVariant = "centered" | "split" | "banner";

type CtaSectionActionConfig = {
  label: string;
  href?: string;
  /** Opens the link in a new tab. */
  external?: boolean;
  /** On a button, a returned promise shows the loading state until it settles. On a link, call
   *  `event.preventDefault()` to hand navigation to a router. */
  onClick?: (event: MouseEvent<HTMLElement>) => unknown;
};

type AvatarGroupMember = {
  name: string;
  /** Needed only when two members share a name. */
  id?: string;
  src?: string;
  tone?: AvatarTone;
  status?: AvatarStatus;
};

type AvatarTone = "neutral" | "blue" | "green" | "amber" | "red";

type AvatarStatus = Exclude<StatusDotStatus, "degraded">;

type StatusDotStatus = "online" | "busy" | "away" | "degraded" | "offline";

type CtaSectionChecklist = {
  title: string;
  steps: readonly string[];
  /** People who slide in beside the last step, such as the teammates it invites. */
  people?: readonly AvatarGroupMember[];
  /** Status text while the steps run and once they are finished. */
  workingLabel?: string;
  doneLabel?: string;
};
```

## Example

Runs as it is after `add cta-section --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { CtaSection } from "@/components/uiframe/CtaSection";
import { Segmented } from "@/components/uiframe/Field";
import css from "./CtaSection.module.css";

const team = [{ name: "Dana Reyes" }, { name: "Omar Lindqvist" }, { name: "Mina Sato" }];
const wait = () => new Promise(resolve => setTimeout(resolve, 1000));

export default function CtaSectionDemo() {
  const [variant, setVariant] = useState("centered");
  const [dismissed, setDismissed] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const was = useRef(dismissed);

  // Dismissing and restoring each remove the button that was pressed, so focus moves to what took its place.
  useEffect(() => {
    if (was.current === dismissed) return;
    was.current = dismissed;
    slot.current?.querySelector("button")?.focus();
  }, [dismissed]);

  return (
    <div className={css.stack}>
      <div className={css.switch}>
        <Segmented label="Layout" value={variant} onChange={setVariant}
          options={[{ value: "centered", label: "Centered" }, { value: "split", label: "Split" }, { value: "banner", label: "Banner" }]} />
      </div>
      {variant === "centered" && (
        <div className={css.frame}>
          <CtaSection title="Keep every customer record in one place" description="Start with an empty workspace or bring a spreadsheet. You can change your mind later."
            primaryAction={{ label: "Create a workspace", onClick: wait }} secondaryAction={{ label: "See how it works", onClick: () => setVariant("split") }}
            people={team} peopleLabel="Teammates to invite" note="Bring your team along. Preview only, nothing is created." />
        </div>
      )}
      {variant === "split" && (
        <div className={css.frame}>
          <CtaSection variant="split" title="From spreadsheet to workspace" description="Import what you have, check it, then share it."
            points={["Match columns before anything is saved", "Undo an import in one step", "Invite people when it looks right"]}
            checklist={{ title: "Studio workspace", steps: ["Create the workspace", "Import customers", "Invite the team"], people: team }}
            primaryAction={{ label: "Start an import", onClick: wait }} />
        </div>
      )}
      {variant === "banner" && <div ref={slot} className={css.bare}>{dismissed
        ? <div className={css.again}><Button variant="secondary" size="sm" onClick={() => setDismissed(false)}>Show the banner again</Button></div>
        : <CtaSection variant="banner" title="Saved views are here" description="Keep a filter and come back to it."
            primaryAction={{ label: "Try it", onClick: wait }} onDismiss={() => setDismissed(true)} />}</div>}
    </div>
  );
}
```
