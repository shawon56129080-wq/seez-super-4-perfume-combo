import comboAsset from "@/assets/combo.jpg.asset.json";
import menAsset from "@/assets/love-you-men.jpg.asset.json";
import womenAsset from "@/assets/love-you-women.jpg.asset.json";
import moonAsset from "@/assets/moon-monster.jpg.asset.json";
import vampireAsset from "@/assets/vampire-blood.jpg.asset.json";

import { IMAGE_SLOTS, uploadedImageUrl, type ImageSlot, type SiteImages } from "./site";

export const DEFAULT_IMAGE_URLS: Record<ImageSlot, string> = {
  combo: comboAsset.url,
  vampire: vampireAsset.url,
  moon: moonAsset.url,
  men: menAsset.url,
  women: womenAsset.url,
};

/** The photo to show in each slot: the owner's upload when there is one, otherwise the original. */
export function resolveImageUrls(images: SiteImages): Record<ImageSlot, string> {
  const urls = { ...DEFAULT_IMAGE_URLS };
  for (const slot of IMAGE_SLOTS) {
    const name = images[slot];
    if (name) urls[slot] = uploadedImageUrl(name);
  }
  return urls;
}

/** Reuse the collection photos after the combo, followed by any extra owner uploads. */
export function heroImageUrls(images: SiteImages): string[] {
  const urls = resolveImageUrls(images);
  return [
    ...new Set([
      urls.combo,
      urls.vampire,
      urls.moon,
      urls.men,
      urls.women,
      ...(images.gallery ?? []).map(uploadedImageUrl),
    ]),
  ];
}
