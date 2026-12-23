import { describe, expect, it } from "vitest";
import { createRootRoute, createRoute, createRouter } from "@tanstack/react-router";
import { sitemapStaticPaths, sitemapXML } from "@/lib/sitemap";

describe("sitemap rules", () => {
  it("lists public pages but not private subtrees or sign-in", () => {
    const root = createRootRoute({ staticData: { sitemap: false } });
    const home = createRoute({
      getParentRoute: () => root,
      path: "/",
      staticData: { sitemap: true },
    });
    const privacy = createRoute({
      getParentRoute: () => root,
      path: "privacy",
      staticData: { sitemap: true },
    });
    const auth = createRoute({
      getParentRoute: () => root,
      path: "auth",
      staticData: { sitemap: false },
    });
    const privateParent = createRoute({
      getParentRoute: () => root,
      id: "_private",
      staticData: { sitemap: "exclude-subtree" },
    });
    const admin = createRoute({
      getParentRoute: () => privateParent,
      path: "admin",
      staticData: { sitemap: true },
    });
    const router = createRouter({
      routeTree: root.addChildren([home, privacy, auth, privateParent.addChildren([admin])]),
    });
    expect(sitemapStaticPaths(router)).toEqual(["/", "/privacy"]);
  });

  it("uses the public origin and omits invented modification dates", () => {
    const xml = sitemapXML("https://admin.seezperfume.shop", [{ path: "/" }, { path: "/privacy" }]);
    expect(xml).toContain("<loc>https://admin.seezperfume.shop/</loc>");
    expect(xml).toContain("<loc>https://admin.seezperfume.shop/privacy</loc>");
    expect(xml).not.toContain("lastmod");
    expect(() =>
      sitemapXML("https://admin.seezperfume.shop", [{ path: "//other.example/" }]),
    ).toThrow("Invalid sitemap path");
  });
});
