"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Building03Icon, Key01Icon } from "@hugeicons/core-free-icons";
import { SignupForm } from "../SignupForm";
import { Toast } from "../Toast";
import { glyph } from "../core";

export default function SignupFormDemo() {
  const [round, setRound] = useState(0);
  const [taken, setTaken] = useState<{ email: string }>();
  const [leaving, setLeaving] = useState(false);
  return (
    <>
      <SignupForm key={round} fieldErrors={taken}
        description="Try taken@example.com to see an answer from the server."
        providers={[
          { id: "sso", label: "Single sign-on", icon: <HugeiconsIcon icon={Building03Icon} {...glyph} /> },
          { id: "passkey", label: "Passkey", icon: <HugeiconsIcon icon={Key01Icon} {...glyph} /> }
        ]}
        onProvider={() => new Promise<void>(resolve => setTimeout(resolve, 1200))}
        onSubmit={async values => {
          setTaken(undefined);
          await new Promise(resolve => setTimeout(resolve, 1000));
          if (values.email !== "taken@example.com") return;
          setTaken({ email: "An account already uses this address." });
          throw new Error("Check your email address and try again.");
        }}
        onContinue={() => { setTaken(undefined); setRound(value => value + 1); }}
        onSignIn={() => setLeaving(true)}
        legal="This is a demo form. Nothing you type leaves this page." />
      <Toast open={leaving} onOpenChange={setLeaving} tone="info" title="Sign in opens here in your app" duration={3200} />
    </>
  );
}
