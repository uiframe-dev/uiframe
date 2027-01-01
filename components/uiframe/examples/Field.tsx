"use client";

import { useState, type FormEvent } from "react";
import { Button } from "../Button";
import { Field, Segmented, Select, Textarea, TextInput } from "../Field";
import css from "./Field.module.css";

const taken = ["northfield", "studio"];

export default function FieldDemo() {
  const [values, setValues] = useState({ name: "", plan: "", access: "invite", about: "" });
  const [tried, setTried] = useState(false);
  const [saved, setSaved] = useState(false);
  const errors = {
    name: !values.name.trim() ? "Enter a workspace name"
      : taken.includes(values.name.trim().toLowerCase()) ? "That name is taken. Try another one." : undefined,
    plan: !values.plan ? "Choose a size" : undefined
  };
  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => {
    setValues({ ...values, [key]: event.target.value });
    setSaved(false);
  };
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTried(true);
    if (errors.name || errors.plan || values.about.length > 80) {
      event.currentTarget.querySelector<HTMLElement>(errors.name ? "#field-name" : errors.plan ? "#field-plan" : "textarea")?.focus();
      return;
    }
    setSaved(true);
  }

  return (
    <form className={css.form} noValidate onSubmit={submit}>
      <Field label="Workspace name" htmlFor="field-name" required hint="You can change it later." marked
        error={tried || values.name.trim() ? errors.name : undefined} success={values.name.trim().length > 2 && "This name is free"}>
        <TextInput autoComplete="off" value={values.name} onChange={set("name")} />
      </Field>
      <Field label="Team size" htmlFor="field-plan" required marked hint="Count everyone who will sign in." error={tried ? errors.plan : undefined}>
        <Select placeholder="Choose a size" value={values.plan} onChange={set("plan")} options={["Just me", "2 to 10", "11 to 50", "More than 50"]} />
      </Field>
      <Field label="Who can join?" hint={values.access === "invite" ? "Only people you invite." : "Anyone with your email domain."}>
        <Segmented label="Who can join" value={values.access} onChange={access => setValues({ ...values, access })}
          options={[{ value: "invite", label: "Invited" }, { value: "domain", label: "Whole company" }]} />
      </Field>
      <Field label="What will you use it for?" marked maxLength={80} hint="A sentence is enough."
        error={values.about.length > 80 ? "Shorten it to 80 characters or fewer" : undefined}>
        <Textarea rows={3} value={values.about} onChange={set("about")} />
      </Field>
      <div className={css.foot}>
        <span role="status">{saved ? "Workspace details checked" : ""}</span>
        <Button type="submit">Continue</Button>
      </div>
    </form>
  );
}
