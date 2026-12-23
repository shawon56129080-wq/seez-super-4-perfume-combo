import { describe, expect, it } from "vitest";

import { reviewEmbedUrl, reviewSchema } from "@/lib/reviews";

describe("customer review rules", () => {
  it("turns YouTube links into the privacy-friendly player", () => {
    const player =
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&playsinline=1&rel=0";
    expect(reviewEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(player);
    expect(reviewEmbedUrl("https://youtu.be/dQw4w9WgXcQ?si=abc")).toBe(player);
    expect(reviewEmbedUrl("https://youtube.com/shorts/dQw4w9WgXcQ")).toBe(player);
  });

  it("wraps Facebook video links in Facebook's own player", () => {
    expect(reviewEmbedUrl("https://www.facebook.com/seezperfume/videos/123456")).toBe(
      "https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Fseezperfume%2Fvideos%2F123456&show_text=false&autoplay=true",
    );
  });

  it("refuses other sites, insecure links and scripts", () => {
    for (const link of [
      "https://example.com/video.mp4",
      "http://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "javascript:alert(1)",
      "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=<script>",
      "not a link",
    ])
      expect(reviewEmbedUrl(link)).toBeNull();
  });

  it("accepts a photo review without a name or text, and only review uploads", () => {
    expect(reviewSchema.parse({ source: "photo", media_path: "review-1765675200000.jpg" })).toEqual(
      {
        source: "photo",
        media_path: "review-1765675200000.jpg",
        customer_name: "",
        caption: "",
      },
    );
    expect(
      reviewSchema.safeParse({ source: "photo", media_path: "combo-1765675200000.jpg" }).success,
    ).toBe(false);
    expect(
      reviewSchema.safeParse({ source: "video-link", video_url: "https://example.com/v" }).success,
    ).toBe(false);
  });
});
