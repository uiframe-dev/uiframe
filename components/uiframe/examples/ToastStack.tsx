"use client";

import { useEffect, useState } from "react";
import { Button } from "../Button";
import { ToastStack, createToastQueue } from "../ToastStack";
import css from "./ToastStack.module.css";

export default function ToastStackDemo() {
  const [toast] = useState(() => createToastQueue());
  useEffect(() => {
    toast({ id: "a", tone: "info", title: "Import finished", description: "412 customers were added.", duration: 0 });
    toast({ id: "b", tone: "warning", title: "3 rows were skipped", description: "They have no email address.", duration: 0 });
    toast({ id: "c", tone: "success", title: "Invoice sent", description: "A copy is in your outbox.", duration: 0 });
  }, [toast]);
  const publish = () => void toast.promise(new Promise(done => setTimeout(done, 1800)), {
    loading: "Publishing price list", success: "Price list published", error: "Price list was not published"
  });
  return (
    <div className={css.demo}>
      <div className={css.row}>
        <Button variant="secondary" onClick={() => toast({
          tone: "info", title: "Order archived", action: { label: "Undo", onPress: () => { toast.success("Order restored"); } }
        })}>Archive</Button>
        <Button variant="secondary" onClick={publish}>Publish</Button>
        <Button variant="secondary" onClick={() => toast.error("Payment was declined", { description: "Ask the customer for another card." })}>Charge card</Button>
        <Button variant="ghost" onClick={() => toast.dismiss()}>Clear</Button>
      </div>
      <ToastStack queue={toast} contained position="bottom-center" />
    </div>
  );
}
