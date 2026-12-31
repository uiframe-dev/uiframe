"use client";

import { Sparkline } from "../Sparkline";
import css from "./Sparkline.module.css";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const cards = [
  { label: "Sign-ups", data: [84, 92, 88, 101, 97, 72, 69, 95, 108, 104, 118, 121, 90, 128], change: "+18%", tone: "green" as const },
  { label: "Projects", data: [310, 312, 318, 316, 324, 322, 321, 330, 334, 341, 339, 348, 347, 356], change: "+4.1%" },
  { label: "Error rate", data: [.8, .7, .9, .8, 1.1, .9, .8, 1, 1.4, 1.2, 1.7, 2.1, 1.9, 2.4], change: "+0.5 pts", tone: "red" as const, percent: true }
];
const rows = [
  { name: "Search API", data: [42, 40, 44, 41, 39, 43, 40, 38, 41, 39], now: "39 ms" },
  { name: "Checkout", data: [118, 121, 117, 130, 142, 139, 151, 148, 160, 158], now: "158 ms" },
  { name: "Exports", data: [402, 390, 377, 381, 360, 342, 350, 331, 318, 322], now: "322 ms" }
];

export default function SparklineDemo() {
  return (
    <div className={css.demo}>
      <div className={css.cards}>
        {cards.map(({ percent, ...card }) => (
          <div key={card.label} className={css.card}>
            <Sparkline {...card} labels={days} formatValue={percent ? value => value.toFixed(1) + "%" : undefined} />
          </div>
        ))}
      </div>
      <div className={css.card}>
        <table className={css.table}>
          <thead><tr><th scope="col">Service</th><th scope="col">Last 10 days</th><th scope="col">Median</th></tr></thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td><Sparkline bare interactive={false} area={false} height={28} tone="neutral" label={`${row.name} median response time`} data={row.data} /></td>
                <td>{row.now}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
