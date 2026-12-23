import { describe, expect, it } from "vitest";

import {
  normalizePhone,
  orderEditSchema,
  orderNoteEditSchema,
  orderSchema,
  orderTotal,
} from "@/lib/order";
import { DEFAULT_PRICE_TAKA, parseImages } from "@/lib/site";

describe("order rules", () => {
  const input = {
    name: "রহিম",
    phone: "01712345678",
    address: "বাড়ি ১২, ধানমন্ডি, ঢাকা",
    quantity: 1,
  };
  it("accepts just a valid phone and defaults to one box with empty optional fields", () => {
    expect(orderSchema.parse({ phone: "01712345678" })).toEqual({
      phone: "01712345678",
      name: "",
      address: "",
      note: "",
      quantity: 1,
      customTotalTaka: null,
    });
  });
  it("allows blank or short name and address without preventing an order", () => {
    expect(orderSchema.safeParse({ ...input, name: "", address: "" }).success).toBe(true);
    expect(orderSchema.safeParse({ ...input, name: "র", address: "ঢাকা" }).success).toBe(true);
  });
  it("still requires a valid mobile number", () => {
    expect(orderSchema.safeParse({}).success).toBe(false);
    expect(orderSchema.safeParse({ phone: "" }).success).toBe(false);
    expect(orderSchema.safeParse({ phone: "12345" }).success).toBe(false);
  });
  it("allows an order without a customer note", () => {
    expect(orderSchema.parse(input).note).toBe("");
  });
  it("keeps the customer's note and trims surrounding whitespace", () => {
    expect(
      orderSchema.parse({ ...input, note: "  বিকেলে ফোন করবেন\nগেটের সামনে আসবেন  " }).note,
    ).toBe("বিকেলে ফোন করবেন\nগেটের সামনে আসবেন");
  });
  it("accepts a short note and rejects more than 300 characters", () => {
    expect(orderSchema.safeParse({ ...input, note: "ক".repeat(300) }).success).toBe(true);
    expect(orderSchema.safeParse({ ...input, note: "ক".repeat(301) }).success).toBe(false);
  });
  it("charges the combo price per box with no delivery fee", () => {
    expect(orderTotal(1, DEFAULT_PRICE_TAKA)).toBe(799);
    expect(orderTotal(3, DEFAULT_PRICE_TAKA)).toBe(2397);
  });

  it("uses the price the owner set in the admin panel", () => {
    expect(orderTotal(3, 899)).toBe(2697);
  });

  it("uses the customer's custom amount as the whole order total", () => {
    expect(orderTotal(1, DEFAULT_PRICE_TAKA, 1500)).toBe(1500);
    expect(orderTotal(3, DEFAULT_PRICE_TAKA, 2000)).toBe(2000);
    expect(orderSchema.parse({ ...input, customTotalTaka: 1500 }).customTotalTaka).toBe(1500);
  });

  it("rejects missing, fractional or excessive custom amounts", () => {
    expect(orderSchema.safeParse({ ...input, customTotalTaka: 0 }).success).toBe(false);
    expect(orderSchema.safeParse({ ...input, customTotalTaka: 12.5 }).success).toBe(false);
    expect(orderSchema.safeParse({ ...input, customTotalTaka: 100001 }).success).toBe(false);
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

describe("owner order corrections", () => {
  const edit = {
    id: "3f2a9c1e-0000-4000-8000-000000000000",
    name: "রহিম",
    phone: "+880 1712-345678",
    address: "বাড়ি ১২, ধানমন্ডি, ঢাকা",
    totalTaka: 750,
  };
  it("stores the corrected phone as 01XXXXXXXXX and keeps the owner's amount", () => {
    const parsed = orderEditSchema.parse(edit);
    expect(parsed.phone).toBe("01712345678");
    expect(parsed.totalTaka).toBe(750);
  });

  it("rejects a wrong phone number, a negative amount and a too-short address", () => {
    expect(orderEditSchema.safeParse({ ...edit, phone: "12345" }).success).toBe(false);
    expect(orderEditSchema.safeParse({ ...edit, totalTaka: -1 }).success).toBe(false);
    expect(orderEditSchema.safeParse({ ...edit, address: "ঢাকা" }).success).toBe(false);
  });
});

describe("owner order note corrections", () => {
  const note = {
    id: "3f2a9c1e-0000-4000-8000-000000000000",
    note: "  বিকেলে ফোন করবেন  ",
  };
  it("trims a saved note and allows clearing it", () => {
    expect(orderNoteEditSchema.parse(note).note).toBe("বিকেলে ফোন করবেন");
    expect(orderNoteEditSchema.parse({ ...note, note: "   " }).note).toBe("");
  });
  it("rejects malformed order ids and notes over 300 characters", () => {
    expect(orderNoteEditSchema.safeParse({ ...note, id: "bad-id" }).success).toBe(false);
    expect(orderNoteEditSchema.safeParse({ ...note, note: "ক".repeat(301) }).success).toBe(false);
  });
});
