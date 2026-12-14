import { describe, expect, it } from "vitest";

import { normalizePhone, orderTotal } from "@/lib/order";
import { DEFAULT_PRICE_TAKA, parseImages } from "@/lib/site";

describe("order rules", () => {
  it("charges the combo price per box with no delivery fee", () => {
    expect(orderTotal(1, DEFAULT_PRICE_TAKA)).toBe(799);
    expect(orderTotal(3, DEFAULT_PRICE_TAKA)).toBe(2397);
  });

  it("uses the price the owner set in the admin panel", () => {
    expect(orderTotal(3, 899)).toBe(2697);
  });

  it("only shows uploaded photos that belong to their slot", () => {
    expect(
      parseImages({
        combo: "combo-1765675200000.jpg",
        moon: "combo-1765675200000.jpg",
        men: "../secret.jpg",
        other: "x",
      }),
    ).toEqual({ combo: "combo-1765675200000.jpg" });
  });

  it("accepts Bangladeshi mobile numbers and rejects others", () => {
    expect(normalizePhone("01712-345678")).toBe("01712345678");
    expect(normalizePhone("+8801712345678")).toBe("01712345678");
    expect(normalizePhone("০১৭১২৩৪৫৬৭৮")).toBe("01712345678");
    expect(normalizePhone("0171234567")).toBeNull();
    expect(normalizePhone("02123456789")).toBeNull();
  });
});
