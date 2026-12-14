import { afterEach, describe, expect, it, vi } from "vitest";
const permission = vi.hoisted(() => ({ allowed: false }));
vi.mock("@/lib/consent", () => ({
  canTrack: async () => permission.allowed,
  onConsentChange: () => () => {},
}));
afterEach(() => {
  delete (window as unknown as { fbq?: unknown }).fbq;
  delete (window as unknown as { _fbq?: unknown })._fbq;
  document.querySelectorAll('script[src*="facebook"]').forEach((s) => s.remove());
  permission.allowed = false;
  vi.resetModules();
});
describe("Meta permission and confirmed purchases", () => {
  it("does not initialize Pixel without advertising permission", async () => {
    const { trackPurchase } = await import("@/lib/pixel");
    await trackPurchase("1234567890", "order-1", 799);
    expect((window as unknown as { fbq?: unknown }).fbq).toBeUndefined();
  });
  it("reports one Purchase per confirmed order with actual value and BDT", async () => {
    permission.allowed = true;
    const { trackPurchase } = await import("@/lib/pixel");
    await trackPurchase("1234567890", "order-2", 1598);
    await trackPurchase("1234567890", "order-2", 1598);
    const queue = (window as unknown as { fbq: { queue: unknown[][] } }).fbq.queue;
    expect(queue.filter((q) => q[2] === "Purchase")).toEqual([
      [
        "trackSingle",
        "1234567890",
        "Purchase",
        { value: 1598, currency: "BDT" },
        { eventID: "order-2" },
      ],
    ]);
  });
  it("does not send a later purchase after permission is withdrawn", async () => {
    permission.allowed = true;
    const { trackPurchase } = await import("@/lib/pixel");
    await trackPurchase("1234567890", "order-3", 799);
    permission.allowed = false;
    await trackPurchase("1234567890", "order-4", 799);
    expect(
      (window as unknown as { fbq: { queue: unknown[][] } }).fbq.queue.filter(
        (q) => q[2] === "Purchase",
      ),
    ).toHaveLength(1);
  });
});
