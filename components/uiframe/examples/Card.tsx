"use client";

import { useState } from "react";
import { Button } from "../Button";
import { Card } from "../Card";
import css from "./Card.module.css";

/** The room the project is about. */
const room = <img className={css.art} src="https://uiframe.dev/photos/scenes/harbour-room.webp" alt="Meeting room with a long table and a wide window onto the harbour" />;

export default function CardDemo() {
  const [followed, setFollowed] = useState(false);
  return (
    <div className={css.grid}>
      <Card title="Harbour office fit-out" description="New meeting rooms and a quieter open floor." media={room}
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
