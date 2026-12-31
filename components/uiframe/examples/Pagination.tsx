"use client";

import { useState } from "react";
import { Pagination } from "../Pagination";
import css from "./Pagination.module.css";

const topics = ["Invoice export", "Password reset", "Seat change", "Import failed", "Tax details", "Refund request", "Domain setup"];
const people = ["Mara Lindqvist", "Tomas Reyes", "Ines Okafor", "Paul Brandt", "Yuki Tanabe"];
const tickets = Array.from({ length: 78 }, (_, index) => ({
  id: "T-" + (4820 - index), topic: topics[(index * 3) % topics.length], person: people[(index * 2 + (index % 7)) % people.length]
}));
const size = 4;

export default function PaginationDemo() {
  const [page, setPage] = useState(6);
  const [few, setFew] = useState(2);
  return (
    <div className={css.stack}>
      <section className={css.card} aria-label="Support tickets">
        <ul className={css.rows}>
          {tickets.slice((page - 1) * size, page * size).map(ticket => (
            <li key={ticket.id}><span>{ticket.topic}</span><span>{ticket.person}</span><span>{ticket.id}</span></li>
          ))}
        </ul>
        <div className={css.foot}>
          <Pagination label="Ticket pages" page={page} pageCount={Math.ceil(tickets.length / size)} onPageChange={setPage} />
        </div>
      </section>
      <div className={css.pair}>
        <div><p className={css.caption}>Few pages</p><Pagination label="Few pages" page={few} pageCount={4} onPageChange={setFew} /></div>
        <div><p className={css.caption}>While loading</p><Pagination label="Disabled pages" page={3} pageCount={5} onPageChange={() => {}} disabled /></div>
      </div>
    </div>
  );
}
