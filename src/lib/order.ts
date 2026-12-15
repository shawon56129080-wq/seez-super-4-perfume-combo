import { z } from "zod";

export const MAX_QUANTITY = 10;

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** 799 -> "৭৯৯" */
export function toBnDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

/** Total for a number of combo boxes at the current combo price; delivery is free everywhere. */
export function orderTotal(quantity: number, priceTaka: number): number {
  return priceTaka * quantity;
}

/** Accepts Bengali or Latin digits, spaces, dashes and a +88 prefix; returns 01XXXXXXXXX or null. */
export function normalizePhone(input: string): string | null {
  const latin = input.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));
  const digits = latin.replace(/[\s\-()+]/g, "").replace(/^88/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export const orderSchema = z.object({
  name: z.string().trim().max(80).default(""),
  phone: z
    .string()
    .trim()
    .max(25)
    .refine((v) => normalizePhone(v) !== null, "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন"),
  address: z.string().trim().max(300).default(""),
  note: z.string().trim().max(300, "নোট ৩০০ অক্ষরের মধ্যে লিখুন").default(""),
  quantity: z.number().int().min(1).max(MAX_QUANTITY).default(1),
  trap: z.string().max(200).optional(),
});

export type OrderInput = z.infer<typeof orderSchema>;

export const MAX_ORDER_TOTAL = 100000;

/** What the owner may correct on an order from the admin panel; the phone is stored as 01XXXXXXXXX. */
export const orderEditSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(2, "আপনার নাম লিখুন").max(80),
  phone: z
    .string()
    .trim()
    .max(25)
    .transform((value, ctx) => {
      const phone = normalizePhone(value);
      if (phone === null) {
        ctx.addIssue({ code: "custom", message: "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন" });
        return z.NEVER;
      }
      return phone;
    }),
  address: z.string().trim().min(8, "সম্পূর্ণ ঠিকানা লিখুন").max(300),
  totalTaka: z.number().int().min(0).max(MAX_ORDER_TOTAL),
});
