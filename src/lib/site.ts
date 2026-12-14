import { DEFAULT_CONTENT, type SiteContent } from "./site-content";
/** Things the owner can change from the admin panel, shared by the page, the admin panel and the server. */
export const DEFAULT_PRICE_TAKA = 799;

export const IMAGE_SLOTS = ["combo", "vampire", "moon", "men", "women"] as const;
export type ImageSlot = (typeof IMAGE_SLOTS)[number];

export const IMAGE_BUCKET = "site-images";
/** Stored file names look like "combo-1765675200000.jpg"; nothing else is ever served. */
export const IMAGE_NAME_RE = /^(combo|vampire|moon|men|women)-\d{10,16}\.(jpg|png|webp)$/;

export const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Extra hero photos the owner adds; they follow the main combo photo in the swipe gallery. */
export const MAX_GALLERY_IMAGES = 8;
export const GALLERY_NAME_RE = /^combo-\d{10,16}\.(jpg|png|webp)$/;

export type SiteImages = Partial<Record<ImageSlot, string>> & { gallery?: string[] };
export type SiteSettings = {
  priceTaka: number;
  images: SiteImages;
  content: SiteContent;
  pixelId: string;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  priceTaka: DEFAULT_PRICE_TAKA,
  images: {},
  content: DEFAULT_CONTENT,
  pixelId: "",
};

/** Keeps only well-formed uploaded file names: one per slot, plus the hero gallery list. */
export function parseImages(value: unknown): SiteImages {
  const images: SiteImages = {};
  if (value === null || typeof value !== "object") return images;
  const record = value as Record<string, unknown>;
  for (const slot of IMAGE_SLOTS) {
    const name = record[slot];
    if (typeof name === "string" && IMAGE_NAME_RE.test(name) && name.startsWith(`${slot}-`)) {
      images[slot] = name;
    }
  }
  const gallery = parseGallery(record["gallery"]);
  if (gallery.length > 0) images.gallery = gallery;
  return images;
}

/** Well-formed, unique gallery file names, capped at MAX_GALLERY_IMAGES. */
export function parseGallery(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const names: string[] = [];
  for (const name of value) {
    if (typeof name === "string" && GALLERY_NAME_RE.test(name) && !names.includes(name)) {
      names.push(name);
    }
    if (names.length === MAX_GALLERY_IMAGES) break;
  }
  return names;
}

export function uploadedImageUrl(name: string): string {
  return `/api/site-image/${name}`;
}

export const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "নতুন",
  confirmed: "কনফার্মড",
  shipped: "পাঠানো হয়েছে",
  delivered: "ডেলিভারড",
  cancelled: "বাতিল",
};
