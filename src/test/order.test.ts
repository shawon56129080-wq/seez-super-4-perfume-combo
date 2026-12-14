import { describe, expect, it } from "vitest";

import { normalizePhone, orderTotal } from "@/lib/order";

describe("order rules", () => {
  it("charges 799 taka per combo with no delivery fee", () => {
    expect(orderTotal(1)).toBe(799);
    expect(orderTotal(3)).toBe(2397);
  });

  it("accepts Bangladeshi mobile numbers and rejects others", () => {
    expect(normalizePhone("01712-345678")).toBe("01712345678");
    expect(normalizePhone("+8801712345678")).toBe("01712345678");
    expect(normalizePhone("০১৭১২৩৪৫৬৭৮")).toBe("01712345678");
    expect(normalizePhone("0171234567")).toBeNull();
    expect(normalizePhone("02123456789")).toBeNull();
  });
});
