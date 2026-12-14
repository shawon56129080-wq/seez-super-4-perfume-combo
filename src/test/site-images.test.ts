import { describe, expect, it } from "vitest";

import { MAX_GALLERY_IMAGES, parseImages } from "@/lib/site";
import { DEFAULT_IMAGE_URLS, heroImageUrls } from "@/lib/site-images";

describe("hero photo gallery", () => {
  it("shows the combo followed by the four collection photos", () => {
    expect(heroImageUrls(parseImages({}))).toEqual([
      DEFAULT_IMAGE_URLS.combo,
      DEFAULT_IMAGE_URLS.vampire,
      DEFAULT_IMAGE_URLS.moon,
      DEFAULT_IMAGE_URLS.men,
      DEFAULT_IMAGE_URLS.women,
    ]);
  });

  it("puts the main photo first, then the owner's extra photos in the order added", () => {
    const images = parseImages({
      combo: "combo-1765675200000.jpg",
      vampire: "vampire-1765675200000.jpg",
      gallery: ["combo-1765675200001.png", "combo-1765675200002.webp"],
    });
    expect(heroImageUrls(images)).toEqual([
      "/api/site-image/combo-1765675200000.jpg",
      "/api/site-image/vampire-1765675200000.jpg",
      DEFAULT_IMAGE_URLS.moon,
      DEFAULT_IMAGE_URLS.men,
      DEFAULT_IMAGE_URLS.women,
      "/api/site-image/combo-1765675200001.png",
      "/api/site-image/combo-1765675200002.webp",
    ]);
  });

  it("drops malformed, foreign and duplicate names and caps the gallery", () => {
    const valid = Array.from({ length: 12 }, (_, i) => `combo-17656752000${10 + i}.jpg`);
    const images = parseImages({
      gallery: ["../secret.jpg", "video-1765675200000.mp4", 7, valid[0], ...valid],
    });
    expect(images.gallery).toEqual(valid.slice(0, MAX_GALLERY_IMAGES));
  });
});
