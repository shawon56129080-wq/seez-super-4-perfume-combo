import { z } from "zod";
import { type ImageSlot } from "./site";

export const contentSchema = z.object({
  headline: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(600),
  collectionTitle: z.string().trim().min(1).max(160),
  orderTitle: z.string().trim().min(1).max(160),
  perfumeNames: z.object({
    vampire: z.string().min(1).max(80),
    moon: z.string().min(1).max(80),
    men: z.string().min(1).max(80),
    women: z.string().min(1).max(80),
  }),
  perfumeNotes: z.object({
    vampire: z.string().max(120),
    moon: z.string().max(120),
    men: z.string().max(120),
    women: z.string().max(120),
  }),
});
export type SiteContent = z.infer<typeof contentSchema>;
export const DEFAULT_CONTENT: SiteContent = {
  headline: "৪টি ভিন্ন প্রিমিয়াম পারফিউম",
  description: "একটি বক্সে চারটি ভিন্ন পারফিউম — প্রতিটি ১০ml, সাথে একটি ফ্রি সারপ্রাইজ গিফট।",
  collectionTitle: "চারটি ভিন্ন মুড",
  orderTitle: "আপনার কম্বো বক্সটি বুক করুন",
  perfumeNames: {
    vampire: "Vampire Blood",
    moon: "Moon Monster",
    men: "Love You — Men's",
    women: "Love You — Women's",
  },
  perfumeNotes: {
    vampire: "ভ্যাম্পায়ার ব্লাড",
    moon: "মুন মনস্টার",
    men: "লাভ ইউ — মেন'স",
    women: "লাভ ইউ — উইমেন'স",
  },
};
export const SLOT_LABELS: Record<ImageSlot, string> = {
  combo: "কম্বোর ছবি",
  vampire: "Vampire Blood",
  moon: "Moon Monster",
  men: "Love You — Men's",
  women: "Love You — Women's",
};
export function parseContent(value: unknown): SiteContent {
  const parsed = contentSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_CONTENT;
}
export const mediaNameSchema = z
  .string()
  .regex(
    /^(combo|vampire|moon|men|women|product|video|review)-[a-zA-Z0-9-]{10,50}\.(jpg|png|webp|mp4|webm)$/,
  );
export const settingsSchema = z.object({
  priceTaka: z.number().int().min(1).max(1000000),
  content: contentSchema,
  pixelId: z.string().regex(/^\d{5,30}$|^$/),
});
export const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(600),
  price_taka: z.number().int().min(0).max(1000000),
  category_id: z.string().uuid().nullable(),
  image_path: z.union([mediaNameSchema, z.literal("")]),
  published: z.boolean(),
});
