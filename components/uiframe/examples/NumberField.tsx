"use client";

import { useState } from "react";
import { NumberField } from "../NumberField";
import css from "./NumberField.module.css";

const euro = new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" });

export default function NumberFieldDemo() {
  const [seats, setSeats] = useState(8);
  const [price, setPrice] = useState(12.5);
  return (
    <div className={css.stage}>
      <div className={css.pair}>
        <NumberField label="Seats" value={seats} onChange={setSeats} min={1} max={12} suffix={n => n === 1 ? " seat" : " seats"} scrub
          hint="Drag the label or hold a button" />
        <NumberField label="Price per seat" value={price} onChange={setPrice} min={0} max={200} step={.5} prefix="€" format={{ minimumFractionDigits: 2 }} />
      </div>
      <div className={css.pair}>
        <NumberField label="Offset" size="sm" defaultValue={-4} min={-20} max={20} suffix=" °C" />
        <NumberField label="Included" size="sm" defaultValue={3} disabled suffix=" users" />
      </div>
      <div className={css.pair}>
        <NumberField label="Rows per export" size="lg" defaultValue={2500} min={100} max={100000} step={100} />
      </div>
      <p className={css.total}><span>Monthly total</span><strong>{euro.format(seats * price)}</strong></p>
    </div>
  );
}
