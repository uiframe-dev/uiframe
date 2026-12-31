"use client";

import { JsonViewer } from "../JsonViewer";

const event = {
  id: "evt_90417",
  type: "order.updated",
  createdAt: "2026-11-22T08:41:07Z",
  live: false,
  attempt: 2,
  order: {
    number: "SO-20418",
    status: "partly_shipped",
    total: 1284.5,
    currency: "EUR",
    discount: null,
    customer: { id: "cus_2041", name: "Northwind Bakery", email: "orders@northwind-bakery.example", "tax-number": "EX-4419920" },
    lines: Array.from({ length: 34 }, (_, index) => ({ sku: `FL-${String(100 + index)}`, name: ["Rye flour 25 kg", "Baking parchment", "Oat flakes 10 kg", "Proofing basket"][index % 4], quantity: 1 + (index * 7) % 12, shipped: index % 3 !== 0 })),
    notes: "Deliver to the side entrance before seven. Call the bakery if the gate is closed."
  },
  previous: { status: "confirmed" },
  warnings: []
};

export default function JsonViewerDemo() {
  return <JsonViewer data={event} rootName="event" label="Webhook payload" defaultDepth={2} pageSize={10} maxHeight={400} />;
}
