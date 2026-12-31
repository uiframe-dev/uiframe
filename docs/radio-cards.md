# Radio cards

Compares richer choices such as plans or delivery speeds side by side and picks one.

- Name: `radio-cards`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add radio-cards
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/radio-cards.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { RadioCards } from "@/components/uiframe/RadioCards";
```

## Props

```ts
type RadioCardsProps = {
  options: readonly RadioCardsOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Name of the group, shown above it. */
  label: ReactNode;
  /** Keeps the name for assistive tech only. */
  hideLabel?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  layout?: "grid" | "list";
  /** Narrowest a grid column may get, in px, before the grid drops one. Default 180. */
  minColumn?: number;
  disabled?: boolean;
  required?: boolean;
  /** Submits the value with the surrounding form. */
  name?: string;
  id?: string;
  className?: string;
};

type RadioCardsOption = {
  value: string;
  label: ReactNode;
  /** One or two short lines under the label. */
  description?: ReactNode;
  /** A price, estimate or other figure: at the end of a list row, at the foot of a grid card. */
  meta?: ReactNode;
  /** Decorative glyph beside the label. */
  icon?: ReactNode;
  disabled?: boolean;
  /** Says why a disabled card cannot be chosen, in place of the description. */
  reason?: ReactNode;
};
```

## Example

Runs as it is after `add radio-cards --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Building03Icon, DeliveryTruck01Icon, FlashIcon, Store01Icon, UserGroupIcon, UserIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { RadioCards } from "@/components/uiframe/RadioCards";
import { glyph } from "@/components/uiframe/core";
import css from "./RadioCards.module.css";

export default function RadioCardsDemo() {
  const [plan, setPlan] = useState("team");
  return (
    <div className={css.stack}>
      <RadioCards label="Plan" value={plan} onChange={setPlan} hint="You can change plans at any time" options={[
        { value: "solo", label: "Solo", icon: <HugeiconsIcon icon={UserIcon} {...glyph} />, description: "One person, up to 500 records", meta: "$9 a month" },
        { value: "team", label: "Team", icon: <HugeiconsIcon icon={UserGroupIcon} {...glyph} />, description: "Up to 20 people with roles and shared views", meta: "$39 a month" },
        { value: "company", label: "Company", icon: <HugeiconsIcon icon={Building03Icon} {...glyph} />, description: "Single sign-on and an audit log", meta: "$120 a month" }
      ]} />
      <RadioCards label="Delivery" layout="list" defaultValue="standard" options={[
        { value: "standard", label: "Standard", icon: <HugeiconsIcon icon={DeliveryTruck01Icon} {...glyph} />, description: "3 to 5 working days", meta: "Free" },
        { value: "express", label: "Express", icon: <HugeiconsIcon icon={FlashIcon} {...glyph} />, description: "Next working day", meta: "$12.00" },
        { value: "pickup", label: "Pick up", icon: <HugeiconsIcon icon={Store01Icon} {...glyph} />, disabled: true, reason: "No store near this address", meta: "Free" }
      ]} />
    </div>
  );
}
```
