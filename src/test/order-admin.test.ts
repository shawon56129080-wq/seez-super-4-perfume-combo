import { describe, expect, it } from "vitest";

import {
  canSendToCourier,
  filterOrders,
  pickForCourier,
  selectVisibleOrders,
} from "@/lib/order-admin";
import { readFileSync } from "node:fs";

const base = {
  status: "new",
  created_at: "2026-12-10T00:00:00Z",
  courier_consignment_id: null,
  courier_status: null,
};

describe("admin order list rules", () => {
  it("allows deleting booked orders but preserves the in-flight booking guard", () => {
    const source = readFileSync("src/lib/admin.functions.ts", "utf8");
    const deletion = source.slice(
      source.indexOf("export const deleteOrders"),
      source.indexOf("const courierKeySchema"),
    );
    expect(deletion).toContain('.or("courier_status.is.null,courier_status.neq.sending")');
    expect(deletion).not.toContain('.is("courier_consignment_id", null)');
    expect(deletion).toContain('.in("id", data.ids)');
    expect(deletion).toContain("if (!allowed) throw new Error");
  });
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

  it("filters by status and searches shipment, address, and customer fields", () => {
    const orders = [
      {
        ...base,
        id: "order-1",
        customer_name: "রহিম",
        phone: "01712345678",
        address: "ঢাকা",
        courier_tracking_code: "TRACK-1",
      },
      {
        ...base,
        id: "order-2",
        status: "confirmed",
        customer_name: "করিম",
        phone: "01812345678",
        address: "চট্টগ্রাম",
        courier_consignment_id: "SF-22",
        courier_tracking_code: null,
      },
    ];
    expect(filterOrders(orders, "", "confirmed").map((order) => order.id)).toEqual(["order-2"]);
    expect(filterOrders(orders, "track-1", null).map((order) => order.id)).toEqual(["order-1"]);
    expect(filterOrders(orders, "ঢাকা", null).map((order) => order.id)).toEqual(["order-1"]);
    expect(filterOrders(orders, "sf-22", null).map((order) => order.id)).toEqual(["order-2"]);
  });

  it("selects visible batches, all, and inverted visible selections without dropping hidden picks", () => {
    expect(selectVisibleOrders(["a", "b", "c"], ["x", "c"], "first", 2)).toEqual(["x", "a", "b"]);
    expect(selectVisibleOrders(["a", "b"], ["x"], "all")).toEqual(["x", "a", "b"]);
    expect(selectVisibleOrders(["a", "b", "c"], ["x", "a"], "invert")).toEqual(["x", "b", "c"]);
  });
});
