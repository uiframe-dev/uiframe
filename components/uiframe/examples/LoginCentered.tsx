"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Building03Icon, Key01Icon, Layers01Icon } from "@hugeicons/core-free-icons";
import { LoginCentered } from "../LoginCentered";
import { glyph } from "../core";

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export default function LoginCenteredDemo() {
  const [round, setRound] = useState(0);
  return (
    <LoginCentered key={round} product="Fieldbook"
      brand={<><HugeiconsIcon icon={Layers01Icon} {...glyph} size={20} />Fieldbook</>}
      providers={[
        { id: "sso", label: "Single sign-on", icon: <HugeiconsIcon icon={Building03Icon} {...glyph} /> },
        { id: "key", label: "Security key", icon: <HugeiconsIcon icon={Key01Icon} {...glyph} /> }
      ]}
      onRequestCode={() => wait(800)}
      onSubmit={async values => {
        await wait(values.method === "passkey" ? 1400 : 800);
        if (values.method === "code" && values.code !== "482913") throw new Error("That code did not match. In this demo it is 482913.");
      }}
      onContinue={() => setRound(value => value + 1)}
      footer="Demo code: 482913. Nothing leaves this page." />
  );
}
