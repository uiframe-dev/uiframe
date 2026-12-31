"use client";

import { useRef, useState } from "react";
import { Button } from "../Button";
import { SignaturePad, type SignaturePadHandle, type SignaturePadValue } from "../SignaturePad";
import css from "./SignaturePad.module.css";

export default function SignaturePadDemo() {
  const pad = useRef<SignaturePadHandle>(null);
  const [signature, setSignature] = useState<SignaturePadValue | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <section className={css.card}>
      <h3>Delivery confirmation</h3>
      <p>Order 20418, 6 parcels, left at reception.</p>
      <SignaturePad ref={pad} signer="Ines Okafor" fileName="delivery-20418" label="Signature of Ines Okafor" onChange={setSignature} />
      <div className={css.foot}>
        <span className={css.preview}>
          {saved ? <><span>Saved</span><img src={saved} alt="Saved signature" /></> : "Nothing saved yet"}
        </span>
        {/* aria-disabled keeps the keyboard on the button when saving empties the pad. */}
        <Button className={css.confirm} aria-disabled={!signature || undefined} onClick={() => {
          if (!signature) return;
          setSaved(signature.dataUrl);
          pad.current?.clear("Signature saved. The pad is ready for the next one.");
        }}>Confirm delivery</Button>
      </div>
    </section>
  );
}
