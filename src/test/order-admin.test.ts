import { describe, expect, it } from "vitest";

import { canSendToCourier, pickForCourier } from "@/lib/order-admin";

const base = {
  status: "new",
  created_at: "2026-12-10T00:00:00Z",
  courier_consignment_id: null,
  courier_status: null,
};

describe("admin order list rules", () => {
  it("picks only orders that can still go to the courier, up to the asked number", () => {
    const orders = [
      { ...base, id: "a" },
      { ...base, id: "b", status: "cancelled" },
      { ...base, id: "c", courier_consignment_id: "131822154" },
      { ...base, id: "d", courier_status: "sending" },
      { ...base, id: "e", courier_status: "unconfirmed" },
      { ...base, id: "f" },
    ];
    expect(pickForCourier(orders, 10)).toEqual(["a", "e", "f"]);
    expect(pickForCourier(orders, 2)).toEqual(["a", "e"]);
    expect(canSendToCourier({ ...base, id: "c", courier_consignment_id: "1" })).toBe(false);
  });
});
