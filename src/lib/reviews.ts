import { z } from "zod";

/** Customer review rules shared by the landing page, the admin panel and the server. */
export const REVIEW_PHOTO_RE = /^review-\d{10,16}\.(jpg|png|webp)$/;
export const REVIEW_VIDEO_RE = /^review-\d{10,16}\.(mp4|webm)$/;
export const REVIEW_THUMBNAIL_RE = /^review-\d{10,16}\.jpg$/;

const YOUTUBE_ID_RE = /^[\w-]{6,20}$/;

/**
 * The player address for a pasted YouTube or Facebook video link, or null for anything else.
 * Computed when the page renders, so a stored link is never framed without passing this check.
 */
export function reviewEmbedUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (host === "youtu.be") id = parts[0];
  else if (host === "youtube.com") {
    if (parts[0] === "watch") id = url.searchParams.get("v");
    else if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") id = parts[1];
  }
  if (id && YOUTUBE_ID_RE.test(id))
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
  if ((host === "facebook.com" || host === "fb.watch") && parts.length > 0)
    return `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.toString())}&show_text=false&autoplay=true`;
  return null;
}

const textFields = {
  customer_name: z.string().trim().max(80).default(""),
  caption: z.string().trim().max(300).default(""),
};

export const reviewSchema = z.discriminatedUnion("source", [
  z.object({
    source: z.literal("photo"),
    media_path: z.string().regex(REVIEW_PHOTO_RE),
    ...textFields,
  }),
  z.object({
    source: z.literal("video-file"),
    media_path: z.string().regex(REVIEW_VIDEO_RE),
    thumbnail_path: z.string().regex(REVIEW_THUMBNAIL_RE),
    ...textFields,
  }),
  z.object({
    source: z.literal("video-link"),
    video_url: z
      .string()
      .trim()
      .max(500)
      .refine((value) => reviewEmbedUrl(value) !== null, "YouTube বা Facebook ভিডিওর লিংক দিন।"),
    ...textFields,
  }),
]);

export const reviewEditSchema = z.object({ id: z.string().uuid(), ...textFields });

export type Review = {
  id: string;
  kind: string;
  media_path: string;
  thumbnail_path: string;
  video_url: string;
  customer_name: string;
  caption: string;
};
