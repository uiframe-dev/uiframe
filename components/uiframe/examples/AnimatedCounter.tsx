"use client";

import { useState } from "react";
import { AnimatedCounter } from "../AnimatedCounter";
import { Button } from "../Button";
import css from "./AnimatedCounter.module.css";

export default function AnimatedCounterDemo() {
  const [total, setTotal] = useState(9862.4);
  const [orders, setOrders] = useState(97);
  return (
    <div className={css.demo}>
      <AnimatedCounter size="lg" label="Sales this week" value={total} decimals={2} prefix="€" rollOnView announce />
      <div className={css.row}>
        <AnimatedCounter size="sm" label="Orders" value={orders} />
        <AnimatedCounter size="sm" label="Average order" value={orders ? total / orders : 0} decimals={2} prefix="€" />
        <AnimatedCounter size="sm" label="Weekly goal" value={total / 200} decimals={0} suffix="%" />
      </div>
      <div className={css.actions}>
        <Button onClick={() => { setTotal(total + 148.75); setOrders(orders + 1); }}>Add order</Button>
        <Button variant="secondary" disabled={orders <= 90} onClick={() => { setTotal(total - 148.75); setOrders(orders - 1); }}>Refund order</Button>
      </div>
    </div>
  );
}
