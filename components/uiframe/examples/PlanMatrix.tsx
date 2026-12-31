"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "../Button";
import { PlanMatrix, type PlanMatrixGroup } from "../PlanMatrix";
import { glyph, VisuallyHidden } from "../core";
import css from "./PlanMatrix.module.css";

const plans = [
  { id: "solo", name: "Solo", price: "$0" },
  { id: "studio", name: "Studio", price: "$18 per seat", badge: "Suggested" },
  { id: "agency", name: "Agency", price: "$42 per seat" }
];
const groups: PlanMatrixGroup[] = [
  { id: "work", label: "Projects and files", rows: [
    { id: "projects", label: "Active projects", values: { solo: "3", studio: "Unlimited", agency: "Unlimited" } },
    { id: "storage", label: "File storage", values: { solo: "2 GB", studio: "200 GB", agency: "2 TB" } },
    { id: "comments", label: "Comments on files", values: { solo: true, studio: true, agency: true } },
    { id: "history", label: "Version history", hint: "Restore any earlier file", values: { solo: "7 days", studio: "1 year", agency: "Forever" } }
  ] },
  { id: "clients", label: "Client work", rows: [
    { id: "guests", label: "Guest reviewers", values: { solo: false, studio: "10 per project", agency: "Unlimited" } },
    { id: "approvals", label: "Approval steps", hint: "Sign off before delivery", values: { solo: false, studio: true, agency: true } },
    { id: "portal", label: "Branded client portal", values: { solo: false, studio: false, agency: true } }
  ] },
  { id: "basics", label: "In every plan", rows: [
    { id: "apps", label: "Desktop and phone apps", values: { solo: true, studio: true, agency: true } },
    { id: "export", label: "Export as PDF and CSV", values: { solo: true, studio: true, agency: true } }
  ] },
  { id: "admin", label: "Security and support", defaultOpen: false, rows: [
    { id: "twofactor", label: "Two-step sign-in", values: { solo: true, studio: true, agency: true } },
    { id: "roles", label: "Custom roles", values: { solo: false, studio: false, agency: true } },
    { id: "log", label: "Activity log", values: { solo: false, studio: "30 days", agency: "1 year" } },
    { id: "support", label: "Support", values: { solo: "Email", studio: "Email", agency: "Email and chat" } }
  ] }
];

export default function PlanMatrixDemo() {
  const [picked, setPicked] = useState("solo");
  return (
    <div className={css.frame}>
      <PlanMatrix label="Compare example plans" stickyTop="var(--site-header)" groups={groups}
        plans={plans.map(plan => ({
          ...plan,
          action: (
            <Button size="sm" variant={plan.badge && plan.id !== picked ? "primary" : "secondary"} className={css.pick}
              aria-pressed={plan.id === picked} onClick={() => setPicked(plan.id)}>
              {plan.id === picked && <HugeiconsIcon icon={Tick02Icon} {...glyph} />}
              <span>{plan.id === picked ? "Chosen" : "Choose"}<VisuallyHidden> {plan.name}</VisuallyHidden></span>
            </Button>
          )
        }))} />
      <p className={css.note}>Example plans for an invented design tool.</p>
    </div>
  );
}
