export const STOREFRONT_ORIGIN = "https://seezperfume.shop";
export const ADMIN_HOSTNAME = "admin.seezperfume.shop";

/** Presentation routing only: the existing admin gate still verifies access. */
export function adminLandingPath(url: URL, method = "GET"): "/admin" | null {
  if (method !== "GET" && method !== "HEAD") return null;
  return url.hostname === ADMIN_HOSTNAME && url.pathname === "/" ? "/admin" : null;
}
