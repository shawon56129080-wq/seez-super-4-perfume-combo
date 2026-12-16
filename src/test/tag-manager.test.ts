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
  document.getElementById("google-tag-manager")?.remove();
  delete (window as unknown as { dataLayer?: unknown }).dataLayer;
  permission.allowed = false;
  permission.listener = () => {};
  vi.resetModules();
});

describe("Google Tag Manager permission and installation", () => {
  it("does not install the container without advertising permission", async () => {
    const { startTagManager } = await import("@/lib/tag-manager");
    startTagManager();
    await Promise.resolve();
    await Promise.resolve();
    expect(document.getElementById("google-tag-manager")).toBeNull();
  });

  it("adds the supplied container to the head once when permitted", async () => {
    permission.allowed = true;
    const { startTagManager } = await import("@/lib/tag-manager");
    startTagManager();
    await vi.waitFor(() => expect(document.getElementById("google-tag-manager")).not.toBeNull());
    startTagManager();
    await Promise.resolve();

    const scripts = document.head.querySelectorAll("#google-tag-manager");
    expect(scripts).toHaveLength(1);
    expect(scripts[0]?.getAttribute("src")).toBe(
      "https://www.googletagmanager.com/gtm.js?id=GTM-WRMQWLGZ",
    );
    const layer = (window as unknown as { dataLayer: Array<Record<string, unknown>> }).dataLayer;
    expect(layer.filter((entry) => entry["event"] === "gtm.js")).toHaveLength(1);
  });

  it("installs after advertising permission is granted", async () => {
    const { startTagManager } = await import("@/lib/tag-manager");
    startTagManager();
    await Promise.resolve();
    await Promise.resolve();
    expect(document.getElementById("google-tag-manager")).toBeNull();

    permission.allowed = true;
    permission.listener();
    await vi.waitFor(() => expect(document.getElementById("google-tag-manager")).not.toBeNull());
  });
});
