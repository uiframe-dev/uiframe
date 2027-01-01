# Form field

Gives any control a label, a hint and an error message, wired for screen readers.

- Name: `form-field`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 5, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add form-field
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/form-field.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { Field } from "@/components/uiframe/Field";
```

## Props

```ts
type FieldProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
  label: ReactNode;
  /** Id of the control. Generated when left out; the kit's own controls pick it up by themselves. */
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  /** Confirms a good value, such as a free username. Takes the place of the hint; an error wins over it. */
  success?: ReactNode;
  required?: boolean;
  /** Writes "Required" or "Optional" beside the label, depending on `required`. */
  marked?: boolean;
  /** Shows a character count. The limit is soft: typing may go past it, which marks the control invalid. */
  maxLength?: number;
  /** Length to show, when it is not simply the number of characters in the control. */
  count?: number;
  disabled?: boolean;
  /** Keeps one message line free, so an error arriving never moves what is below. */
  reserved?: boolean;
  children: ReactNode;
};
```

## Example

Runs as it is after `add form-field --example`, which also brings its stylesheet and sample data.

```tsx
import { useState, type FormEvent } from "react";
import { Button } from "@/components/uiframe/Button";
import { Field, Segmented, Select, Textarea, TextInput } from "@/components/uiframe/Field";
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
```
