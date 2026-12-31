"use client";

import { useState } from "react";
import { Building03Icon, DeliveryTruck01Icon, FlashIcon, Store01Icon, UserGroupIcon, UserIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { RadioCards } from "../RadioCards";
import { glyph } from "../core";
import css from "./RadioCards.module.css";

export default function RadioCardsDemo() {
  const [plan, setPlan] = useState("team");
  return (
    <div className={css.stack}>
      <RadioCards label="Plan" value={plan} onChange={setPlan} hint="You can change plans at any time" options={[
        { value: "solo", label: "Solo", icon: <HugeiconsIcon icon={UserIcon} {...glyph} />, description: "One person, up to 500 records", meta: "$9 a month" },
        { value: "team", label: "Team", icon: <HugeiconsIcon icon={UserGroupIcon} {...glyph} />, description: "Up to 20 people with roles and shared views", meta: "$39 a month" },
        { value: "company", label: "Company", icon: <HugeiconsIcon icon={Building03Icon} {...glyph} />, description: "Single sign-on and an audit log", meta: "$120 a month" }
      ]} />
      <RadioCards label="Delivery" layout="list" defaultValue="standard" options={[
        { value: "standard", label: "Standard", icon: <HugeiconsIcon icon={DeliveryTruck01Icon} {...glyph} />, description: "3 to 5 working days", meta: "Free" },
        { value: "express", label: "Express", icon: <HugeiconsIcon icon={FlashIcon} {...glyph} />, description: "Next working day", meta: "$12.00" },
        { value: "pickup", label: "Pick up", icon: <HugeiconsIcon icon={Store01Icon} {...glyph} />, disabled: true, reason: "No store near this address", meta: "Free" }
      ]} />
    </div>
  );
}
