import { describe, expect, it } from "vitest";

import {
  buildCourierParcel,
  courierInvoice,
  isBalanceAnswer,
  parseCourierBooking,
} from "@/lib/courier";

const order = {
  id: "3f2a9c1e-0000-4000-8000-000000000000",
  customer_name: "রহিম",
  phone: "01712345678",
  address: "বাড়ি ১২, ধানমন্ডি, ঢাকা",
  quantity: 2,
  total_taka: 1598,
};

describe("Steadfast courier booking", () => {
  it("collects exactly the stored order total as cash on delivery", () => {
    const parcel = buildCourierParcel(order);
    expect(parcel.cod_amount).toBe(1598);
    expect(parcel.recipient_phone).toBe("01712345678");
    expect(parcel.invoice).toBe("SEEZ-3F2A9C1E");
    expect(courierInvoice(order.id)).toBe(parcel.invoice);
  });

  it("shows a Steadfast order ID only when Steadfast confirms the parcel", () => {
    expect(
      parseCourierBooking({
        status: 200,
        consignment: { consignment_id: 131822154, tracking_code: "7DB724A65D4" },
      }),
    ).toEqual({ consignmentId: "131822154", trackingCode: "7DB724A65D4" });
    expect(parseCourierBooking({ status: 400, errors: { invoice: ["taken"] } })).toBeNull();
    expect(parseCourierBooking({ status: 200, message: "ok" })).toBeNull();
    expect(parseCourierBooking("Unauthorized")).toBeNull();
  });

  it("accepts keys only when Steadfast answers with the account balance", () => {
    expect(isBalanceAnswer({ status: 200, current_balance: 0 })).toBe(true);
    expect(isBalanceAnswer({ status: 401, message: "Unauthorized" })).toBe(false);
    expect(isBalanceAnswer(null)).toBe(false);
  });
});
