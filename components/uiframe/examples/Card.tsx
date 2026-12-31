"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Card } from "../Card";
import css from "./Card.module.css";

function Plan() {
  return (
    <svg className={css.art} viewBox="0 0 320 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Floor plan with four rooms">
      <path d="M60 28h200v94H60zM150 28v40M150 88v34M150 68H60M196 122V80h64" />
      <path data-mark="" d="M150 68a20 20 0 0 1 20 20h-20z" />
    </svg>
  );
}

export default function CardDemo() {
  const [followed, setFollowed] = useState(false);
  return (
    <div className={css.grid}>
      <Card title="Harbour office fit-out" description="New meeting rooms and a quieter open floor." media={<Plan />}
        avatar={<span className={css.face}>MC</span>} meta="Maya Chen" status={followed ? "You follow this project" : "Updated 2 hours ago"}
        action={<Button size="sm" variant="secondary" aria-pressed={followed} onClick={() => setFollowed(!followed)}>{followed ? "Following" : "Follow"}</Button>}
        details={
          <dl className={css.facts}>
            <div><dt>Budget</dt><dd>$84,000</dd></div>
            <div><dt>Handover</dt><dd>18 September</dd></div>
            <div><dt>Open question</dt><dd>Which of the two glass partitions fits the fire plan?</dd></div>
          </dl>
        } />
      <Card title="Return policy" description="Customers have 30 days to send an item back. Opened items get store credit."
        avatar={<span className={css.face}>JO</span>} meta="Jonas Okafor" status="Reviewed in May">
        <ul className={css.points}>
          <li>Free returns by post or in store</li>
          <li>Refunds go back to the original payment method</li>
          <li>Made-to-order pieces cannot be returned</li>
        </ul>
      </Card>
    </div>
  );
}
