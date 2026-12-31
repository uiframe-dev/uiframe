"use client";

import { Button } from "../Button";
import { CardStack } from "../CardStack";
import css from "./CardStack.module.css";

const requests = [
  { id: "r1", name: "Lena Brandt", role: "Weekend baker", facts: [["Experience", "6 years"], ["Starts", "1 December"], ["Hours", "16 a week"]] },
  { id: "r2", name: "Omar Reyes", role: "Delivery driver", facts: [["Experience", "3 years"], ["Starts", "Right away"], ["Hours", "32 a week"]] },
  { id: "r3", name: "Priya Nair", role: "Shop manager", facts: [["Experience", "9 years"], ["Starts", "15 January"], ["Hours", "40 a week"]] },
  { id: "r4", name: "Jonas Falk", role: "Apprentice baker", facts: [["Experience", "New to baking"], ["Starts", "1 February"], ["Hours", "24 a week"]] },
  { id: "r5", name: "Clara Weiss", role: "Pastry chef", facts: [["Experience", "11 years"], ["Starts", "4 January"], ["Hours", "38 a week"]] }
];

export default function CardStackDemo() {
  return (
    <CardStack
      label="Applications" items={requests} getKey={item => item.id} getLabel={item => item.name}
      actions={{ left: "Pass", right: "Shortlist" }}
      renderCard={item => (
        <div className={css.card}>
          <span className={css.mark} aria-hidden="true">{item.name.split(" ").map(part => part[0]).join("")}</span>
          <h3>{item.name}</h3>
          <p>{item.role}</p>
          <dl>{item.facts.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
        </div>
      )}
      renderEmpty={(decisions, reset) => (
        <>
          <p>{decisions.filter(entry => entry.side === "right").length} of {decisions.length} shortlisted</p>
          <Button variant="secondary" size="sm" onClick={reset}>Review again</Button>
        </>
      )}
    />
  );
}
