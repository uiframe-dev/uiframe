"use client";

import { useState } from "react";
import { MoneyInput } from "../MoneyInput";
import css from "./MoneyInput.module.css";

export default function MoneyInputDemo() {
  const [amount, setAmount] = useState<number | null>(124950);
  const [currency, setCurrency] = useState("USD");
  return (
    <div className={css.stage}>
      <MoneyInput label="Invoice amount" value={amount} onChange={setAmount} currency={currency} onCurrencyChange={setCurrency}
        min={currency === "JPY" ? 1 : 100} max={currency === "JPY" ? 5000 : 500000} />
      <MoneyInput label="Travel budget" defaultCurrency="EUR" currencies={["EUR"]} locale="de-DE" defaultValue={null} quickAdd={[]}
        hint="Grouping and symbol follow the locale" />
      <p className={css.stored}>Stored as {amount === null ? "empty" : `${amount} minor units`}, {currency}</p>
    </div>
  );
}
