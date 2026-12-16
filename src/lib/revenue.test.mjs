import assert from "node:assert/strict";
import test from "node:test";
import { calculateCollectedRevenue } from "./revenue.ts";

test("counts completed booking value once and keeps confirmed payments on open bookings", () => {
  const revenue = calculateCollectedRevenue(
    [
      { id: "closed", status: "closed", amount: 100 },
      { id: "sold", status: "sold", amount: 200 },
      { id: "completed", status: "completed", amount: 400 },
      { id: "open", status: "in_progress", amount: 300 },
    ],
    [
      { id: "closed-order", booking_id: "closed" },
      { id: "sold-order", booking_id: "sold" },
      { id: "completed-order", booking_id: "completed" },
      { id: "open-order", booking_id: "open" },
    ],
    [
      { order_id: "closed-order", amount: 100, status: "confirmed" },
      { order_id: "sold-order", amount: 200, status: "confirmed" },
      { order_id: "completed-order", amount: 400, status: "confirmed" },
      { order_id: "open-order", amount: 50, status: "confirmed" },
      { order_id: "open-order", amount: 75, status: "pending" },
    ],
  );

  assert.equal(revenue, 750);
});
