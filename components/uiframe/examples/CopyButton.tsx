"use client";

import { CopyButton } from "../CopyButton";
import css from "./CopyButton.module.css";

const rows = [
  { name: "Workspace ID", value: "wsp_example_4f81c2" },
  { name: "Webhook address", value: "https://hooks.example.com/v1/intake/4f81c2/orders" },
  { name: "Install command", value: "npm install @example/client" }
];

export default function CopyButtonDemo() {
  return (
    <div className={css.card}>
      <dl className={css.list}>
        {rows.map(row => (
          <div key={row.name}>
            <dt>{row.name}</dt>
            <dd><code title={row.value}>{row.value}</code><CopyButton iconOnly variant="ghost" size="sm" value={row.value} label={`Copy ${row.name.toLowerCase()}`} /></dd>
          </div>
        ))}
      </dl>
      <div className={css.foot}>
        <CopyButton value={rows.map(row => `${row.name}: ${row.value}`).join("\n")} label="Copy all details" copiedLabel="Details copied" />
        <CopyButton value="" label="Copy secret" disabled />
      </div>
    </div>
  );
}
