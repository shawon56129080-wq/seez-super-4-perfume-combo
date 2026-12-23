import { describe, expect, it } from "vitest";
import { adminLandingPath } from "@/lib/site-domains";
import server from "@/server";

describe("storefront and admin addresses", () => {
  it("redirects initial admin requests without serving storefront data", async () => {
    const response = await server.fetch(new Request("https://admin.seezperfume.shop/"), {}, {});
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://admin.seezperfume.shop/admin");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.text()).toBe("");
  });

  it("opens the admin flow at the admin domain's root", () => {
    expect(adminLandingPath(new URL("https://admin.seezperfume.shop/"))).toBe("/admin");
    expect(adminLandingPath(new URL("https://admin.seezperfume.shop/"), "HEAD")).toBe("/admin");
  });

  it("leaves the main website and previews on their storefront", () => {
    for (const origin of [
      "https://seezperfume.shop",
      "https://www.seezperfume.shop",
      "http://localhost:8080",
      "https://id-preview--9970d72a-fd4e-4c25-80ba-19fef6c8d701.lovable.app",
      "https://seez-scent-surprise-box.lovable.app",
      "https://admin.seezperfume.shop.other.example",
    ])
      expect(adminLandingPath(new URL(origin))).toBeNull();
  });

  it("does not intercept admin pages, sign-in callbacks, media, or mutations", () => {
    for (const path of [
      "/admin",
      "/auth",
      "/auth-callback?code=example",
      "/api/site-video/example.mp4",
      "/_serverFn/example",
    ])
      expect(adminLandingPath(new URL(path, "https://admin.seezperfume.shop"))).toBeNull();
    expect(adminLandingPath(new URL("https://admin.seezperfume.shop/"), "POST")).toBeNull();
  });
});
