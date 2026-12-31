# Toggle group

Keeps a compact row of view or formatting toggles, one at a time or several together.

- Name: `toggle-group`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `motion@^15.0.3`
- Files: 4, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add toggle-group
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/toggle-group.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { ToggleGroup } from "@/components/uiframe/ToggleGroup";
```

## Props

```ts
type ToggleGroupProps = Shared & (
  | { multiple?: false; value?: string; defaultValue?: string; onChange?: (value: string) => void }
  | { multiple: true; value?: readonly string[]; defaultValue?: readonly string[]; onChange?: (value: string[]) => void }
);

type Shared = {
  options: readonly (string | ToggleGroupOption)[];
  /** Accessible name of the group, such as "Text style". */
  label: string;
  /** Shows only the icons; labels become accessible names. */
  iconOnly?: boolean;
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
};

type ToggleGroupOption = {
  value: string;
  /** Visible text, or the accessible name and tooltip when the group shows icons only. */
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
};
```

## Example

Runs as it is after `add toggle-group --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import {
  GridViewIcon, ListViewIcon, Calendar03Icon, TextAlignCenterIcon, TextAlignLeftIcon, TextAlignRightIcon, TextBoldIcon,
  TextItalicIcon, TextUnderlineIcon
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { ToggleGroup } from "@/components/uiframe/ToggleGroup";
import { glyph } from "@/components/uiframe/core";
import css from "./ToggleGroup.module.css";

export default function ToggleGroupDemo() {
  const [style, setStyle] = useState<string[]>(["bold", "italic"]);
  const [align, setAlign] = useState("left");
  return (
    <div className={css.stack}>
      <div className={css.bar}>
        <ToggleGroup label="Text style" iconOnly multiple value={style} onChange={setStyle} options={[
          { value: "bold", label: "Bold", icon: <HugeiconsIcon icon={TextBoldIcon} {...glyph} /> },
          { value: "italic", label: "Italic", icon: <HugeiconsIcon icon={TextItalicIcon} {...glyph} /> },
          { value: "underline", label: "Underline", icon: <HugeiconsIcon icon={TextUnderlineIcon} {...glyph} /> }
        ]} />
        <ToggleGroup label="Alignment" iconOnly value={align} onChange={setAlign} options={[
          { value: "left", label: "Align left", icon: <HugeiconsIcon icon={TextAlignLeftIcon} {...glyph} /> },
          { value: "center", label: "Align center", icon: <HugeiconsIcon icon={TextAlignCenterIcon} {...glyph} /> },
          { value: "right", label: "Align right", icon: <HugeiconsIcon icon={TextAlignRightIcon} {...glyph} /> }
        ]} />
      </div>
      <p className={css.page} style={{
        fontWeight: style.includes("bold") ? 500 : 400, fontStyle: style.includes("italic") ? "italic" : "normal",
        textDecoration: style.includes("underline") ? "underline" : "none", textAlign: align as "left"
      }}>
        The replacement part left the warehouse this morning and should reach you on Thursday.
      </p>
      <div className={css.bar}>
        <ToggleGroup label="View" defaultValue="list" options={[
          { value: "list", label: "List", icon: <HugeiconsIcon icon={ListViewIcon} {...glyph} /> },
          { value: "grid", label: "Grid", icon: <HugeiconsIcon icon={GridViewIcon} {...glyph} /> },
          { value: "calendar", label: "Calendar", icon: <HugeiconsIcon icon={Calendar03Icon} {...glyph} />, disabled: true }
        ]} />
        <ToggleGroup label="Range" size="sm" defaultValue="1W" options={["1D", "1W", "1M", "1Y"]} />
        <ToggleGroup label="Density" size="sm" defaultValue="Cozy" options={["Cozy", "Compact"]} disabled />
      </div>
    </div>
  );
}
```
