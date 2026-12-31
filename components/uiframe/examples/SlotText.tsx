"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Segmented } from "../Field";
import { SlotText } from "../SlotText";
import css from "./SlotText.module.css";

const periods: Record<string, { revenue: number; orders: number; note: string }> = {
  Week: { revenue: 8940, orders: 126, note: "Mon to Sun" },
  Month: { revenue: 41275, orders: 583, note: "1 to 31 March" },
  Year: { revenue: 486320, orders: 7014, note: "Since January" }
};
const dollars = (value: number) => "$" + value.toLocaleString("en-US");

export default function SlotTextDemo() {
  const [period, setPeriod] = useState("Month");
  const [live, setLive] = useState(false);
  const { revenue, orders, note } = periods[period];
  return (
    <div className={css.demo}>
      <div className={css.card}>
        <Segmented label="Period" value={period} onChange={setPeriod} options={Object.keys(periods)} />
        <dl className={css.stats}>
          <div><dt>Revenue</dt><dd><SlotText value={revenue} format={dollars} announce /></dd></div>
          <div><dt>Orders</dt><dd><SlotText value={orders} spins={0} duration={.7} /></dd></div>
        </dl>
        <p className={css.note}>{note}</p>
      </div>
      <div className={css.launch}>
        <strong><SlotText value={live ? "Live now" : "Opens soon"} spins={2} announce /></strong>
        <Button variant="secondary" size="sm" onClick={() => setLive(!live)}>{live ? "Close store" : "Open store"}</Button>
      </div>
    </div>
  );
}
