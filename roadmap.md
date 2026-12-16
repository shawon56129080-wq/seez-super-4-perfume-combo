# Current work

- Google Tag Manager container GTM-WRMQWLGZ installs into the main layout head only with advertising permission, with one start event and no duplicate loader. Privacy settings and notice name Google. All 45 tests passed; Chromium verified refusal, acceptance, the correct head script/request and consent withdrawal. The external request was stubbed, so Google receipt and the container's own tag configuration remain unverified. Needs publishing and separate Hostinger deployment.

- TikTok Pixel base code DCH083BC77U8HJIRUC0G is installed in the storefront head behind the existing advertising-consent gate, with page views only and immediate consent withdrawal. Privacy notice and cookie settings name TikTok. All 42 tests passed; Chromium verified no code/request after refusal, the correct Pixel request and page-view command after consent, and revokeConsent on withdrawal. TikTok's external script was stubbed, so provider receipt remains unverified. Needs publishing and separate Hostinger deployment; no customer matching or TikTok Purchase events added.

- Custom order amount: Custom sits above ১ বক্স and reveals a customer-entered whole-order total; standard box prices remain unchanged. Verified on desktop/mobile, including blank validation, switching back to ২ বক্স = ১৫৯৮, a ১৫০০-taka persisted order and its confirmation; test order removed. All 39 tests passed. Needs publishing and separate Hostinger deployment.

- Phone-only orders: name/address optional, one box by default, valid phone still mandatory; admin shows missing details without inventing customer data. Verified blank/invalid phone rejection, mobile phone-only submission and saved admin order after reload; test order removed. All 37 tests passed. Needs publishing and separate Hostinger deployment.

- Customer note below the complete address and above quantity: optional compact field, persisted with the order and shown in private admin cards. Verified on desktop/mobile by submitting an order with a multiline note, checking admin display and reload, and deleting only the test order. All 34 tests passed. Needs publishing and separate Hostinger deployment.

- Classic Bengali order-form typography: labels, quantity selector, confirmation button and payment note use a scoped serif token; customer entry fields remain clear sans-serif. Verified at 1280px and 390px including quantity totals; no order submitted. Needs publishing and separate Hostinger deployment.

- Order links target the form directly; form comes before the booking heading and numbered benefits on phone and desktop. Running-app checks passed at 1280px and 390px; no order was submitted. Needs publishing.

- Video thumbnails generated for all three existing videos and automatically during new uploads; horizontal swipe gallery with inline click-to-play. Verified existing thumbnail generation in admin and desktop/mobile storefront: three loaded photos, no video requests before click, single horizontal row, arrows scroll, real inline playback, one active player. New-upload flow was not exercised end to end. Needs publishing; Hostinger storefront deployment remains separate.

- Per-order delete button at the top-left of each card, including booked orders; confirmation warns about permanent removal and unchanged courier parcels. Verified in the running admin on desktop/mobile: cancel keeps the order, confirm deletes it and reload keeps it gone. Only a test order was deleted. Needs publishing to reach the admin address.

- Owner can edit any order's name, phone, address and total from an edit button at the top of each order card, including orders already sent to Steadfast (panel copy only; form says so). Verified in preview with a temporary test admin and test orders (removed). Needs publishing to reach the admin address.

- Admin orders: Steadfast keys can be entered in the panel (verified with Steadfast before saving), bulk select 10/20/30, bulk send and bulk status change, colour per status, nightly permanent deletion of orders older than 3 days. Verified in preview with a temporary test admin and test orders (removed). Real keys and a real booking still wait on the owner; changes need publishing to reach the admin address.

- Steadfast Courier in admin orders: send button, stored Steadfast order ID and tracking code. Waits on the owner's Steadfast API Key and Secret Key (STEADFAST_API_KEY, STEADFAST_SECRET_KEY); a real booking has not been made.

- Four collection photos now reused as hero slides after the combo photo; tests passed and desktop/mobile checks verified all four loaded images, arrows, dots and Order Now.

- Large minimal Order Now button directly beneath the hero image; perfume chips moved below it. Mobile slide arrows enabled. Verified on phone and computer: full-width CTA below the image opens the inline order form. Gallery parsing tests passed; no extra owner photos added.

- Swipeable hero photo gallery with owner-managed extra photos in admin: verified end to end in preview with a temporary test admin (add in admin, swipe on phone, arrows on computer, remove); test photos and access removed.

- Chat buttons are floating right-side logo buttons (verified). WhatsApp automation paused at the owner's request; nothing connected.
- Collection/products/videos area now on the black background like the logo (golden line texture rejected by owner); videos are small 9:16 cards. Verified on phone and computer in preview.

- WhatsApp and Messenger contact buttons verified on desktop/mobile in preview; Messenger username seezperfume resolved from the supplied Facebook share link. Messenger button opens the correct destination in a new tab (external service stubbed; no message sent); real Messenger conversation requires the owner's signed-in check. Hostinger deployment remains separate and unverified.

- Separate website and admin addresses prepared: exact admin hostname root redirects to the existing protected admin flow; storefront links use seezperfume.shop. All 18 tests passed; preview browser checks confirmed the order form, signed-out admin guard and return link. Live custom-domain behavior waits on publication.
- Confirmed hosting split: storefront stays on Hostinger at seezperfume.shop; admin stays on Lovable at admin.seezperfume.shop. Do not move root-domain DNS to Lovable. Repairing the external storefront and its shared order/content connection waits on the Hostinger Website Dashboard screenshot to identify deployment type and available configuration. Admin-domain changes still require publication.

- Completed selected security fixes: verified status-only order updates, self-only role checks, consumed invitations stay revoked and hidden videos reject new requests. Active settings policies verified; all five findings marked fixed and temporary records removed.
- Completed SEO review: approved sitemap correction verified in preview, including only the homepage and privacy page with the primary public domain; crawler reference verified and finding marked fixed. Live availability waits on the next publish.

Completed: secure admin access, order list/status updates, editable combo price/copy/perfume names, photo replacement, display-only products/categories, uploaded videos, Pixel ID configuration and consent-gated browser Purchase wiring. Browser tests passed with an temporary test admin; test rows removed.

- Meta Conversions API waits on a linked Meta connection. Browser Pixel receipt waits on the real Pixel ID and Meta Events Manager verification.
- The owner must sign in using the invited Google email; real Google sign-in has not been exercised by the agent.
- Published-site image verification waits on publishing; this project currently reports not published. Preview images, including a replacement upload, were checked.

- Customer Reviews section (photo and video tabs above the order form) with a Reviews area in admin for adding, editing text and deleting.
