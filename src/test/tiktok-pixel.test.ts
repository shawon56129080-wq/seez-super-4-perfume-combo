import { afterEach, describe, expect, it, vi } from "vitest";

const permission = vi.hoisted(() => ({
  allowed: false,
  listener: () => {},
}));

vi.mock("@/lib/consent", () => ({
  canTrack: async () => permission.allowed,
  onConsentChange: (listener: () => void) => {
    permission.listener = listener;
    return () => {};
  },
}));

afterEach(() => {
  document.getElementById("tiktok-pixel-base")?.remove();
  delete (window as unknown as { ttq?: unknown }).ttq;
  delete (window as unknown as { TiktokAnalyticsObject?: unknown }).TiktokAnalyticsObject;
  permission.allowed = false;
  permission.listener = () => {};
  vi.resetModules();
});

describe("TikTok Pixel permission and base code", () => {
  it("does not install the Pixel without advertising permission", async () => {
    const { startTikTokPixel } = await import("@/lib/tiktok-pixel");
    startTikTokPixel();
    await Promise.resolve();
    await Promise.resolve();
    expect(document.getElementById("tiktok-pixel-base")).toBeNull();
  });

  it("adds the supplied base code to the head once when permitted", async () => {
    permission.allowed = true;
    const { startTikTokPixel } = await import("@/lib/tiktok-pixel");
    startTikTokPixel();
    await vi.waitFor(() => expect(document.getElementById("tiktok-pixel-base")).not.toBeNull());
    startTikTokPixel();
    await Promise.resolve();
    const scripts = document.head.querySelectorAll("#tiktok-pixel-base");
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.textContent).toContain("ttq.load('DCH083BC77U8HJIRUC0G')");
    expect(scripts[0]?.textContent).toContain("ttq.page()");
  });

  it("revokes TikTok consent when advertising permission is withdrawn", async () => {
    permission.allowed = true;
    const revokeConsent = vi.fn();
    (window as unknown as { ttq: { revokeConsent: () => void } }).ttq = { revokeConsent };
    const { startTikTokPixel } = await import("@/lib/tiktok-pixel");
    startTikTokPixel();
    await vi.waitFor(() => expect(document.getElementById("tiktok-pixel-base")).not.toBeNull());
    permission.allowed = false;
    permission.listener();
    await vi.waitFor(() => expect(revokeConsent).toHaveBeenCalledOnce());
  });
});
