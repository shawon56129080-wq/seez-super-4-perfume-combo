<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Customer chat buttons are ordinary external links, not messaging integrations; use owner-provided destinations and never invent a contact address.

- Order totals, phone validation and form schemas live in `src/lib/order.ts`; standard totals use `site_settings` price, while Custom uses the customer's validated whole-order amount. UI and server share the calculation; the server still fails closed if settings cannot be read.
- Orders are written only by the `placeOrder` server function with the admin client; the `orders` table has no visitor policies, so never insert from the browser.
- Storefront orders require only a valid phone; default optional text to empty and quantity to one in `orderSchema`. Keep admin correction validation separate so customer-field defaults do not weaken it.
- Optional customer notes use the shared order schema and `orders.customer_note`; show nonempty notes only in protected admin order cards, keeping visitor order reads denied.
- The page is a single Bengali landing page for ad traffic: keep it one route, mobile-first, with the order form on the page.
- Scope classic Bengali typography to order-form labels, quantity and confirmation copy via the font-classic token; keep customer input fields sans-serif for legibility.

- Admin routes live under `_authenticated`; every private server function validates the bearer and admin role. Admin activation atomically consumes a confirmed-email invite once, so removed roles cannot be reactivated automatically. Role checks accept only the caller's own user ID.
- Signed-in clients can update only an order's status (column grant). Owner corrections to name, phone, address and total go through the `editOrder` server function (admin check, `orderEditSchema`, admin client) never while a booking is in flight; edits after booking change only the panel's copy, which the form states.
- Store public storefront settings in `site_settings`, products/categories/videos in their respective tables; use `site-content.ts` schemas and authenticated RLS for edits.
- Uploaded media uses private Cloud buckets; public media handlers serve only active published references. Videos stream through a no-store handler that checks publication on every request and never exposes storage links, preventing reuse after withdrawal.
- Meta, TikTok and Google Tag Manager load only under `canTrack("advertising")`, without customer matching; TikTok sends PageView only. Meta Purchase uses a persisted order's stable ID and total; CAPI needs a verified Meta connection.
- Sitemap URLs derive from required route-level staticData.sitemap decisions; exclude private/auth/API routes and private subtrees, use the primary public origin, and omit lastmod without authoritative page timestamps.
- Keep domain presentation rules in `site-domains.ts`: only the exact admin hostname's root enters `/admin`, on both initial requests and client navigation; leave preview storefronts, auth callbacks, APIs and access checks unchanged. Storefront links from admin/auth use the public website origin to avoid returning to the admin entry.
- Hero gallery photos are a `gallery` list inside `site_settings.images`, parsed only by `parseImages`; the image handler serves a file only while a slot or the gallery references it.
- Keep the hero Order Now anchor directly below the gallery and outside its overlays; it scrolls to the existing inline order form.
- Resolve hero slides with site-images.ts: reuse the combo and four collection slots before extra uploads, so replacement photos stay synchronized without duplicated files.

- Courier booking lives in `courier.ts` (pure parcel/response rules) and `courier.server.ts` (Steadfast call with project secrets). `sendOrderToCourier` claims the order with the admin client before calling out, so one order never books two parcels; courier columns are never writable by signed-in clients.
- Admin order list rules (courier eligibility, bulk picks, age cut-off, status colours) live in `order-admin.ts`; bulk courier sends loop the single-order `sendOrderToCourier` so every parcel keeps its server-side claim. Orders older than the owner's keep period are deleted by a nightly SQL-only database job, at the owner's explicit request.
- Courier keys entered in admin live in `courier_settings`, a server-only table with no client policies; they are verified with Steadfast before saving and never returned to the browser. Project secrets are only a fallback.
- Single and bulk order deletion use the admin-checked `deleteOrders` function and block in-flight bookings; booked orders may be removed from the panel with confirmation that this does not cancel a courier parcel.
- Capture video thumbnails at admin upload (`video-thumbnail.ts`) into the private image bucket as `site_videos.thumbnail_path`; serve only published references, no-store. `VideoGallery` stays horizontal; videos load only after a click, in the shared `media-lightbox.tsx`.

- Reviews: `reviews` table + `reviews.ts`; frame links only via `reviewEmbedUrl` after a play click; `review-` files are served only while a row references them.
