# Input group

One field that joins an input with fixed text, icons, a picker and actions such as copy, reveal and clear.

- Name: `input-group`
- Tier: free, MIT licence
- Category: Inputs, component
- Packages: `@hugeicons/core-free-icons@^4.5.1`, `@hugeicons/react@^1.1.11`, `motion@^15.0.3`
- Files: 20, in `components/uiframe/`

## Install

```bash
npx -y https://uiframe.dev/uiframe.tgz add input-group
```

Or with the shadcn CLI: `npx shadcn@latest add https://uiframe.dev/r/input-group.json`

## Import

```tsx
import "@/components/uiframe/tokens.css"; // once, at the root of your app
import { InputGroup } from "@/components/uiframe/InputGroup";
```

## Props

```ts
type InputGroupProps = ComponentPropsWithRef<"div"> & {
  /** Switches off the input and every part. A disabled `Field` around the group does the same. */
  disabled?: boolean;
  /** Marks the input as invalid. An error on the `Field` around the group does the same. */
  invalid?: boolean;
};
```

## Example

Runs as it is after `add input-group --example`, which also brings its stylesheet and sample data.

```tsx
import { useEffect, useRef, useState, type FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons";
import { Field } from "@/components/uiframe/Field";
import {
  InputGroup, InputGroupAddon, InputGroupButton, InputGroupClear, InputGroupCopy, InputGroupInput, InputGroupSelect
} from "@/components/uiframe/InputGroup";
import { Kbd } from "@/components/uiframe/Kbd";
import { glyph } from "@/components/uiframe/core";
import css from "./InputGroup.module.css";

const currencies = [
  { value: "usd", label: "US dollar", short: "USD", sign: "$" },
  { value: "eur", label: "Euro", short: "EUR", sign: "€" },
  { value: "gbp", label: "British pound", short: "GBP", sign: "£" }
];
const protocols = [{ value: "https", label: "https://" }, { value: "http", label: "http://" }];
const customers = ["Alder Studio", "Birchwood Labs", "Canal House", "Dune Optics", "Elm and Rye", "Fjord Supply", "Harbor Foods", "Linden Press"];
const taken = ["harbor", "studio", "team"];
const key = "demo_7Qm2xV9kLr4TzB8n";

export default function InputGroupDemo() {
  const [address, setAddress] = useState("alder-studio");
  const [amount, setAmount] = useState("1,250.00");
  const [currency, setCurrency] = useState("usd");
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState(false);
  const search = useRef<HTMLInputElement>(null);

  const found = customers.filter(name => name.toLowerCase().includes(query.trim().toLowerCase())).length;
  const fault = !address ? undefined
    : !/^[a-z0-9-]+$/.test(address) ? "Use small letters, numbers and hyphens"
    : taken.includes(address) ? "This address is taken" : undefined;

  return (
    <div className={css.demo}>
      <Field label="Workspace address" error={fault} hint="Your team signs in here." success={address && !fault && "This address is free"}>
        <InputGroup>
          <InputGroupAddon variant="segment" id="demo-address-start">https://</InputGroupAddon>
          <InputGroupInput value={address} onChange={event => setAddress(event.target.value)} placeholder="your-team"
            autoCapitalize="none" autoComplete="off" spellCheck={false} aria-describedby="demo-address-start demo-address-end" />
          <InputGroupAddon variant="segment" id="demo-address-end">.uiframe.test</InputGroupAddon>
        </InputGroup>
      </Field>

      <Field label="Invoice amount" hint={`Billed in ${currencies.find(item => item.value === currency)?.short}.`}>
        <InputGroup>
          <InputGroupAddon aria-hidden="true">{currencies.find(item => item.value === currency)?.sign}</InputGroupAddon>
          <InputGroupInput inputMode="decimal" autoComplete="off" placeholder="0.00" value={amount}
            onChange={event => setAmount(event.target.value.replace(/[^\d.,]/g, ""))} />
          <InputGroupSelect label="Currency" options={currencies} value={currency} onChange={setCurrency} />
        </InputGroup>
      </Field>

      <WebhookField />

      <Field label="Secret key" hint="Example key. Keep a real one out of your code.">
        <InputGroup>
          <InputGroupInput readOnly value={visible ? key : key.slice(0, 5) + "•".repeat(12)} />
          <InputGroupButton iconOnly aria-label="Show key" aria-pressed={visible} onClick={() => setVisible(!visible)}>
            <HugeiconsIcon icon={visible ? ViewOffIcon : ViewIcon} {...glyph} />
          </InputGroupButton>
          <InputGroupCopy value={key} />
        </InputGroup>
      </Field>

      <Field label="Find a customer" hint={found ? `${found} of ${customers.length} customers match.` : "No customer has that name."}>
        <InputGroup>
          <InputGroupAddon><HugeiconsIcon icon={Search01Icon} {...glyph} /></InputGroupAddon>
          <InputGroupInput ref={search} type="search" autoComplete="off" placeholder="Name" value={query} onChange={event => setQuery(event.target.value)} />
          <InputGroupClear shown={!!query} onClear={() => setQuery("")} label="Clear search">
            <Kbd keys="/" size="sm" listen onTrigger={() => search.current?.focus()} />
          </InputGroupClear>
        </InputGroup>
      </Field>

      <Field label="Custom domain" disabled hint="Available on the Studio plan.">
        <InputGroup>
          <InputGroupInput placeholder="portal.example.com" />
          <InputGroupButton>Connect</InputGroupButton>
        </InputGroup>
      </Field>
    </div>
  );
}

function WebhookField() {
  const [protocol, setProtocol] = useState("https");
  const [path, setPath] = useState("hooks.example.com/orders");
  const [state, setState] = useState<"idle" | "testing" | "ok" | "empty">("idle");
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function edited() {
    window.clearTimeout(timer.current);
    setState("idle");
  }
  function test(event: FormEvent) {
    event.preventDefault();
    if (state === "testing") return;
    if (!path.trim()) { setState("empty"); input.current?.focus(); return; }
    setState("testing");
    timer.current = window.setTimeout(() => setState("ok"), 1100);
  }

  return (
    <form onSubmit={test} noValidate>
      <Field label="Webhook endpoint" hint={state === "testing" ? "Sending a sample order." : "We send new orders to this address."}
        error={state === "empty" && "Enter an address to test"} success={state === "ok" && "Sample order received"}>
        <InputGroup>
          <InputGroupSelect label="Protocol" options={protocols} value={protocol} onChange={next => { setProtocol(next); edited(); }} />
          <InputGroupInput ref={input} inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="example.com/hooks"
            value={path} onChange={event => { setPath(event.target.value); edited(); }} />
          <InputGroupButton type="submit" loading={state === "testing"}>Test</InputGroupButton>
        </InputGroup>
      </Field>
    </form>
  );
}
```
