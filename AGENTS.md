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

- Order total calculation, phone validation and the order form schema live in `src/lib/order.ts`; the current combo price comes from `site_settings` and both UI and server use it. The server must fail closed if price lookup fails, preserving historical order totals.
- Orders are written only by the `placeOrder` server function with the admin client; the `orders` table has no visitor policies, so never insert from the browser.
- The page is a single Bengali landing page for ad traffic: keep it one route, mobile-first, with the order form on the page.

- Admin routes live under `_authenticated`; every private server function validates the bearer and admin role. Admin activation uses a confirmed-email invite; never grant the first visitor admin access.
- Store public storefront settings in `site_settings`, products/categories/videos in their respective tables; use `site-content.ts` schemas and authenticated RLS for edits.
- Uploaded media uses private Cloud buckets; public media handlers serve only active published references. This keeps unpublished uploads private despite public landing-page media.
- Meta Pixel runs only under `canTrack("advertising")`, with no customer matching; Purchase follows a persisted order and uses its stable ID and actual total. CAPI requires a verified linked Meta connection.
