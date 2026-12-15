import { describe, expect, it, vi } from "vitest";
import { serveSiteVideo, serveSiteVideoThumbnail } from "@/lib/site-video.server";

describe("published video access", () => {
  it("serves a thumbnail only while its video is published, without caching or redirects", async () => {
    const name = "video-1765675200000.jpg";
    const request = new Request("https://example.com/api/site-video-thumbnail/" + name);
    let published = true;
    const open = vi.fn(
      async () =>
        new Response("image", {
          headers: { "Content-Type": "image/jpeg", Location: "https://private.example/token" },
        }),
    );
    const access = { isPublished: async () => published, open };
    const response = await serveSiteVideoThumbnail(name, request, access);
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("Location")).toBeNull();
    published = false;
    expect((await serveSiteVideoThumbnail(name, request, access)).status).toBe(404);
    expect(open).toHaveBeenCalledTimes(1);
  });
  const name = "video-1765675200000.webm";
  const request = new Request("https://example.com/api/site-video/" + name);

  it("streams published content without a reusable storage link", async () => {
    const response = await serveSiteVideo(name, request, {
      isPublished: async () => true,
      open: async () =>
        new Response("video bytes", {
          headers: { Location: "https://private.example/token", "Content-Type": "video/webm" },
        }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Location")).toBeNull();
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.text()).toBe("video bytes");
  });

  it("denies the next request after a video is unpublished", async () => {
    let published = true;
    const open = vi.fn(async () => new Response("video bytes"));
    const access = { isPublished: async () => published, open };
    expect((await serveSiteVideo(name, request, access)).status).toBe(200);
    published = false;
    expect((await serveSiteVideo(name, request, access)).status).toBe(404);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("preserves byte-range playback responses", async () => {
    const response = await serveSiteVideo(name, request, {
      isPublished: async () => true,
      open: async () =>
        new Response("part", {
          status: 206,
          headers: { "Content-Range": "bytes 0-3/10", "Accept-Ranges": "bytes" },
        }),
    });
    expect(response.status).toBe(206);
    expect(response.headers.get("Content-Range")).toBe("bytes 0-3/10");
  });

  it("rejects invalid filenames before opening storage", async () => {
    const isPublished = vi.fn(async () => true);
    const open = vi.fn(async () => new Response("private"));
    expect((await serveSiteVideo("../secret.webm", request, { isPublished, open })).status).toBe(
      404,
    );
    expect(isPublished).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
  });
});
