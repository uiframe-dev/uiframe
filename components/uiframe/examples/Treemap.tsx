"use client";

import { useState } from "react";
import { Segmented } from "../Field";
import { Treemap, type TreemapNode } from "../Treemap";
import css from "./Treemap.module.css";

// Plan, monthly revenue, accounts, growth in percent.
type Plan = [string, number, number, number];
const regions: Record<string, Record<string, Plan[]>> = {
  Americas: {
    "United States": [["Team", 7200, 610, 18], ["Business", 8900, 240, 26], ["Solo", 2300, 1420, 9]],
    Canada: [["Team", 1500, 130, 21], ["Business", 1100, 42, 12]], Brazil: [["Team", 900, 160, 34], ["Solo", 620, 410, 28]]
  },
  Europe: {
    Germany: [["Business", 3400, 96, 14], ["Team", 1900, 170, 22]], France: [["Team", 1600, 140, 11], ["Business", 1300, 38, 17]],
    Türkiye: [["Team", 1200, 210, 38], ["Solo", 540, 460, 31]], Spain: [["Team", 980, 92, 8]]
  },
  "Asia Pacific": {
    Japan: [["Business", 2100, 52, 19], ["Team", 1250, 88, 24]], Australia: [["Team", 1400, 120, 16]], India: [["Solo", 760, 980, 40], ["Team", 690, 150, 36]]
  },
  "Middle East": { Emirates: [["Business", 1150, 26, 29]], "Saudi Arabia": [["Business", 940, 20, 33]] }
};
const tree = (by: 1 | 2): TreemapNode => ({
  id: "all", label: "All regions",
  children: Object.entries(regions).map(([region, countries]) => ({
    id: region, label: region,
    children: Object.entries(countries).map(([country, plans]) => ({
      id: country, label: country, children: plans.map(plan => ({ id: country + plan[0], label: plan[0], value: plan[by], color: plan[3] }))
    }))
  }))
});
const trees: Record<string, TreemapNode> = { revenue: tree(1), accounts: tree(2) };

export default function TreemapDemo() {
  const [by, setBy] = useState("revenue");
  return (
    <div className={css.demo}>
      <Segmented label="Size tiles by" value={by} onChange={setBy} options={[{ value: "revenue", label: "Revenue" }, { value: "accounts", label: "Accounts" }]} />
      <div className={css.card}>
        <Treemap
          data={trees[by]} label={by === "revenue" ? "Monthly revenue" : "Accounts"} height={380} colorLabel="Growth" formatColor={value => `+${Math.round(value)}%`}
          formatValue={value => by === "revenue" ? "$" + (value / 1000).toFixed(1) + "K" : value.toLocaleString("en-US")}
        />
      </div>
    </div>
  );
}
