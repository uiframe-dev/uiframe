"use client";

import { useState } from "react";
import { Button } from "../Button";
import { DatePicker } from "../DatePicker";
import { Dialog } from "../Dialog";
import { DropdownMenu } from "../DropdownMenu";
import { Field, TextInput } from "../Field";
import { SelectMenu } from "../SelectMenu";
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
