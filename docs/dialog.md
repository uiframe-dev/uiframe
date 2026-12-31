# Dialog

A modal surface for a decision or short task that has to finish before the page continues.

- Name: `dialog`
- Tier: free, MIT licence
- Category: Disclosure, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 8, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add dialog
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/dialog.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Dialog } from "@/components/uiframe/Dialog";
```

## Props

```ts
type DialogProps = {
  /** The control that opens the dialog. Focus returns to it on close. */
  trigger?: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: DialogSlot;
  /** Action row, pinned under the scrolling body. The first control in the dialog gets focus unless one has `data-autofocus`. */
  footer?: DialogSlot;
  size?: "sm" | "md" | "lg";
  /** Use "alertdialog" when the person must answer before going on. */
  role?: "dialog" | "alertdialog";
  /** False removes Escape, outside press and the close button; only your own actions close it. */
  dismissible?: boolean;
  closeLabel?: string;
  className?: string;
};

type DialogSlot = ReactNode | ((close: () => void) => ReactNode);
```

## Example

Runs as it is after `add dialog --example`, which also brings its stylesheet and sample data.

```tsx
import { useState } from "react";
import { Button } from "@/components/uiframe/Button";
import { DatePicker } from "@/components/uiframe/DatePicker";
import { Dialog } from "@/components/uiframe/Dialog";
import { DropdownMenu } from "@/components/uiframe/DropdownMenu";
import { Field, TextInput } from "@/components/uiframe/Field";
import { SelectMenu } from "@/components/uiframe/SelectMenu";
import css from "./Dialog.module.css";

const people = [
  { value: "mara", label: "Mara Lindqvist", description: "Operations" },
  { value: "tomas", label: "Tomas Reed", description: "Billing" },
  { value: "ines", label: "Ines Varga", description: "Support" }
];

/** Two steps in one dialog. The title follows the step, and the menus open above the dialog. */
function ReviewDialog() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [person, setPerson] = useState("mara");
  const [day, setDay] = useState<Date | null>(null);
  const [repeat, setRepeat] = useState("Once");
  const name = people.find(entry => entry.value === person)?.label;
  return (
    <Dialog
      open={open} onOpenChange={next => { setOpen(next); if (next) setStep(0); }}
      trigger={<Button>Schedule review</Button>}
      title={step ? "Check the details" : "Schedule a review"}
      description={step ? "The reviewer gets a reminder the day before." : "Choose who checks the list and when."}
      footer={close => (
        <>
          <Button variant="secondary" onClick={step ? () => setStep(0) : close}>{step ? "Back" : "Cancel"}</Button>
          <Button disabled={!day} onClick={step ? close : () => setStep(1)}>{step ? "Schedule" : "Continue"}</Button>
        </>
      )}
    >
      {step ? (
        <dl className={css.facts}>
          <div><dt>Reviewer</dt><dd>{name}</dd></div>
          <div><dt>Due</dt><dd>{day?.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}</dd></div>
          <div><dt>Repeats</dt><dd>{repeat}</dd></div>
        </dl>
      ) : (
        <div className={css.form}>
          <SelectMenu label="Reviewer" options={people} value={person} onChange={setPerson} />
          <DatePicker label="Due date" value={day} onChange={setDay} placeholder="Choose a day" />
          <div className={css.repeat}>
            <span>Repeats: {repeat.toLowerCase()}</span>
            <DropdownMenu label="Change" align="end" items={["Once", "Every month", "Every quarter"].map(label => ({ label, onSelect: () => setRepeat(label) }))} />
          </div>
        </div>
      )}
    </Dialog>
  );
}

export default function DialogDemo() {
  const [name, setName] = useState("Quarterly accounts");
  const [draft, setDraft] = useState(name);
  const [renaming, setRenaming] = useState(false);
  const [archived, setArchived] = useState(false);
  return (
    <div className={css.stage}>
      <p className={css.status} role="status">{name}{archived ? " is archived" : " is active"}</p>
      <div className={css.row}>
        <ReviewDialog />
        <Dialog
          open={renaming} onOpenChange={next => { setRenaming(next); if (next) setDraft(name); }}
          trigger={<Button variant="secondary">Rename list</Button>}
          title="Rename list" description="Everyone with access sees the new name."
          footer={close => (
            <>
              <Button variant="secondary" onClick={close}>Cancel</Button>
              <Button type="submit" form="rename-list" disabled={!draft.trim()}>Save name</Button>
            </>
          )}
        >
          <form id="rename-list" onSubmit={event => { event.preventDefault(); setName(draft.trim()); setRenaming(false); }}>
            <Field label="Name" htmlFor="list-name">
              <TextInput id="list-name" data-autofocus="" value={draft} onChange={event => setDraft(event.target.value)} />
            </Field>
          </form>
        </Dialog>
        <Dialog
          role="alertdialog" dismissible={false}
          trigger={<Button variant="danger">{archived ? "Restore list" : "Archive list"}</Button>}
          title={archived ? "Restore this list?" : "Archive this list?"}
          description={archived ? "It returns to the sidebar with its 42 records." : "Its 42 records stay readable, but nobody can edit them until the list is restored."}
          footer={close => (
            <>
              <Button variant="secondary" onClick={close}>Keep as is</Button>
              <Button variant={archived ? "primary" : "danger"} onClick={() => { setArchived(!archived); close(); }}>{archived ? "Restore" : "Archive"}</Button>
            </>
          )}
        />
        <Dialog
          size="md" trigger={<Button variant="ghost">Import rules</Button>} title="How import matches records"
          description="Rules run from top to bottom. The first match wins."
          footer={close => <Button onClick={close}>Done</Button>}
        >
          <ol className={css.rules}>
            {["Same record ID", "Same email address", "Same phone number, ignoring spaces", "Same company name and postcode", "Same external reference", "Same name and date of birth", "Same tax number", "Same address and surname"].map((rule, index) => (
              <li key={rule}>
                <span>{rule}</span>
                <span className={css.note}>{index < 3 ? "Updates the existing record" : "Asks you to confirm the match before anything changes"}</span>
              </li>
            ))}
          </ol>
        </Dialog>
      </div>
    </div>
  );
}
```
