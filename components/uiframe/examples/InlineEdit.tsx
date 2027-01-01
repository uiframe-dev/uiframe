"use client";

import { useRef, useState } from "react";
import { InlineEdit } from "../InlineEdit";
import css from "./InlineEdit.module.css";

const wait = (ms: number) => new Promise(done => setTimeout(done, ms));

export default function InlineEditDemo() {
  const [name, setName] = useState("Autumn supplier review");
  const [about, setAbout] = useState("Compare delivery times, prices and return rates for the six packaging suppliers before we renew the contracts in November.");
  const [code, setCode] = useState("PRJ-0148");
  const tries = useRef(0);
  return (
    <div className={css.card}>
      <InlineEdit as="h3" label="Project name" value={name} validate={next => next ? null : "A project needs a name"}
        onSave={async next => { await wait(900); setName(next); }} />
      <InlineEdit as="p" variant="body" multiline label="Description" value={about} placeholder="Add a description"
        onSave={async next => { await wait(700); setAbout(next); }} />
      <div className={css.fields}>
        <span>Reference (the first save fails, so you can see the retry)</span>
        <InlineEdit variant="body" label="Reference" value={code}
          onSave={async next => { await wait(800); if (tries.current++ % 2 === 0) throw new Error("offline"); setCode(next); }} />
        <span>Owner</span>
        <InlineEdit variant="body" label="Owner" value="Ines Marlowe" disabled onSave={() => {}} />
      </div>
    </div>
  );
}
