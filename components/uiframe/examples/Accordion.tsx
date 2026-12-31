"use client";

import { Accordion } from "../Accordion";
import css from "./Accordion.module.css";

export default function AccordionDemo() {
  return (
    <div className={css.stage}>
      <Accordion
        defaultValue={["edit"]}
        items={[
          { value: "edit", title: "What happens if two people edit the same record?", content: "The second person sees what changed and chooses which version to keep. Nothing is overwritten without asking." },
          { value: "undo", title: "Can I undo an import?", content: "Yes, for 30 days. Open the import from the activity log and choose Undo. Records edited since then are listed first so you can check them." },
          { value: "export", title: "Which formats can I export?", content: "CSV and JSON. Filters and column order carry over to the file." }
        ]}
      />
      <div className={css.panel}>
        <Accordion
          multiple defaultValue={["access"]}
          items={[
            { value: "access", title: "Access", note: "3 people", content: "Mara and Ines can edit. Tomas can view." },
            { value: "fields", title: "Required fields", note: "2 fields", content: "Name and email must be filled before a record can be saved." },
            { value: "billing", title: "Billing", note: "Owner only", content: "", disabled: true }
          ]}
        />
      </div>
    </div>
  );
}
