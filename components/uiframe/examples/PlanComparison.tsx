"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Building03Icon, Clock01Icon, Download01Icon, Folder01Icon, LockKeyIcon, Mail01Icon, CheckListIcon, UserGroupIcon
} from "@hugeicons/core-free-icons";
import { PlanComparison } from "../PlanComparison";
import { glyph } from "../core";

const icon = (value: typeof Folder01Icon) => <HugeiconsIcon icon={value} {...glyph} />;

export default function PlanComparisonDemo() {
  return (
    <PlanComparison
      description="Example plans for a project tool."
      plans={[
        { id: "a", name: "Plan A", description: "For one small team", price: { monthly: 10, yearly: 8 } },
        { id: "b", name: "Plan B", description: "For several teams that work together", price: { monthly: 24, yearly: 18 }, badge: "Suggested" }
      ]}
      features={[
        { id: "projects", label: "Active projects", icon: icon(Folder01Icon), values: { a: "Unlimited", b: "Unlimited" } },
        { id: "spaces", label: "Shared workspaces", icon: icon(Building03Icon), values: { a: "1 workspace", b: "Unlimited" } },
        { id: "guests", label: "Guest reviewers", icon: icon(UserGroupIcon), values: { a: "5 per project", b: "Unlimited" } },
        { id: "history", label: "Version history", icon: icon(Clock01Icon), values: { a: "30 days", b: "1 year" } },
        { id: "approvals", label: "Approval steps", icon: icon(CheckListIcon), values: { a: false, b: true } },
        { id: "roles", label: "Custom roles", icon: icon(LockKeyIcon), values: { a: false, b: true } },
        { id: "exports", label: "File exports", icon: icon(Download01Icon), values: { a: true, b: true } },
        { id: "support", label: "Support", icon: icon(Mail01Icon), values: { a: "Email", b: "Priority email" } }
      ]}
      footnote="Example prices in USD"
    />
  );
}
