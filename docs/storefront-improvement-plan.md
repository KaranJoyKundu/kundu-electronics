# Kundu Electronics — Storefront Improvement Plan

**Status:** In progress  
**Repository:** `KaranJoyKundu/kundu-electronics`  
**Production domain:** https://kundu.tech  
**Scope:** Storefront, catalogue, ordering, Telegram operations, customer experience and image assets.

> Dark-mode redesign is intentionally deferred until boss feedback. Existing backend configuration, payment credentials, Supabase policies and production secrets must be preserved.

## Route contract
- [x] Keep the existing storefront homepage at `/shop`.
- [x] Use `/shop/products` as the product catalogue landing page.
- [x] Keep product details at `/shop/products/[slug]`.
- [x] Preserve checkout, cart, account, order, admin and API compatibility.

## Phase 1 — Audit and safeguards
- [x] Inspect current `main`, route structure, components, styling and integrations.
- [x] Identify current search, cart, order, payment and Telegram flows.
- [ ] Identify relevant tests and build commands.
- [x] Preserve Supabase, auth, payment, Telegram credentials and existing Vercel project.
- [ ] Record baseline build/typecheck/lint results.

## Phase 2 — Contact and search
- [x] Replace combined Call/WhatsApp contact treatment with **Call Here**.
- [x] Use **Get in touch** and the supplied Kundu Electronics description.
- [x] Show `+880 1570 263442` with a direct Call action.
- [x] Keep the contact page link at `/shop/contact`.
- [x] Add recognizable icons/logos beside Call, WhatsApp, Facebook and other existing social links.
- [x] Fix search **View all results**, preserving the search query.
- [x] Improve no-results state and add a WhatsApp contact action prefilled with the search query.

## Phase 3 — Cart and delivery choices
- [x] Replace the current delivery-speed selector with a professional delivery/pickup selector.
- [x] KUET pickup: free (৳0), Pocket Gate, KUET, Khulna.
- [x] KUET home delivery: ৳50, subject to address eligibility.
- [ ] Preserve existing Khulna-area options where supported and show eligibility at checkout.
- [x] Make cart actions prominent and clear: **Order from Website** and **Order from WhatsApp**.
- [x] Website action continues through existing checkout.
- [x] WhatsApp action generates a readable order summary: items, quantities, prices, subtotal, delivery/pickup, fee, total, payment choice and customer details when available.
- [x] Opening WhatsApp must not falsely create or complete a website order.
- [ ] Validate empty cart, unavailable stock and malformed order states.

## Phase 4 — Storefront information and images
- [x] On `/shop`, place the store information block after product search/product discovery.
- [x] Pickup: Pocket Gate, KUET, Khulna.
- [x] Opening hours: Open 24/7.
- [x] Payment: Cash on delivery, bKash, Nagad.
- [x] Delivery: Khulna-area delivery options shown at checkout.
- [x] At delivery: Check your order before accepting.
- [ ] Inspect the supplied ZIP README and map assets before replacement.
- [x] Use responsive, optimized in-page image rendering; images should not unexpectedly open as raw downloads.
- [ ] Replace intended product/project/site images with the corresponding user-provided assets.
- [ ] Preserve filenames where useful; add appropriate dimensions, alt text, object-fit and fallbacks.
- [ ] Do not add unnecessary image credits for user-owned assets; retain legally required notices for third-party assets.
- [ ] Remove stale references only after verifying they are unused.

## Phase 5 — Customer-facing pages
- [x] Improve order-status page hierarchy, timeline, status visuals and responsive layout.
- [x] Rename **Refresh order list** to **Refresh page** and make it actually refresh.
- [ ] Ensure order status synchronizes across devices.
- [x] Redesign `/shop/account` to match the storefront and clarify orders/profile/actions.
- [x] Preserve authentication and account functionality.
- [x] Correct the About-page colour treatment for: “Make common parts easier to get. Keep useful components close to campus, reduce waiting and shipping hassle, and make project work a little less stressful.”
- [ ] Check all updated pages on desktop and mobile.

## Phase 6 — Telegram order operations
- [x] Diagnose why Telegram slash commands were not reaching the webhook.
- [x] Trace order creation, payment verification, webhook/trigger paths, errors and duplicate delivery.
- [x] Make one primary Telegram message per order containing order ID, customer/contact details, items, quantities, pricing, totals, delivery/pickup, payment method/reference and statuses.
- [x] Update the existing order message for payment verification and status changes where Telegram supports editing; avoid separate payment messages.
- [x] Add idempotency and safe retry behavior.
- [x] Keep order creation independent of Telegram delivery; notification failure does not undo a saved order.
- [x] Add secure admin commands: `/start`, `/help`, `/dashboard`, `/orders`, `/order ORDER_ID`, `/pending`, `/reviews`, `/stats`, `/products`, `/inventory`, `/support`, `/refresh`, `/website`, `/settings`.
- [x] Restrict commands and actions to the authorized administrator/chat ID.
- [x] Require confirmation for sensitive actions and log administrative changes.
- [x] Expose only the minimum customer data needed in Telegram.

## Phase 7 — Statistics
- [x] Ensure valid placed orders increment orders-placed statistics once.
- [x] Keep placed and completed counts separate.
- [x] Increment completed only when an order reaches completed status.
- [x] Prevent duplicate counting on retries/repeated status updates.
- [x] Keep website/admin statistics consistent.

## Phase 8 — Dark mode (HOLD)
- [ ] Wait for boss feedback; do not implement before it arrives.
- [ ] Then define cohesive colour tokens for backgrounds, surfaces, text, borders, controls, badges, status states and overlays.
- [ ] Check contrast, focus/hover/disabled/loading/error/success states and every storefront route.

## Phase 9 — Verification and deployment
- [x] Run the Vercel production build (Next.js build completed successfully). Local lint/test suites were not run.
- [x] Test route navigation, search, no-results contact, cart, delivery calculation and side-by-side WhatsApp/website actions.
- [ ] Verify image mapping, rendering, fallbacks and mobile behavior.
- [ ] Test order status/account flows without placing unintended real orders.
- [ ] Test Telegram with a safe test order and verify one message per order plus message updates.
- [ ] Verify admin authorization and command safety.
- [ ] Verify order statistics and idempotency.
- [x] Check visible console/runtime errors, broken links, image failures and horizontal overflow on the audited storefront routes.
- [x] Deploy to the existing production project and verify the deployment reached READY.

## Image archive handoff
The archive is on the user's Windows computer at:

`C:\Users\pc\KUNDU_PRODUCT_IMAGES_FINAL.zip`

The archive is on the user's Windows machine and is not attached to this conversation. Image replacement remains blocked until the archive is staged and its README/mapping can be inspected.

Paste this into PowerShell to safely stage the archive without overwriting existing assets or deleting the ZIP:

```powershell
$ErrorActionPreference = "Stop"
$repo = "C:\Users\pc\OneDrive\Desktop\bussniess website\kundu-electronics"
$zip = "C:\Users\pc\KUNDU_PRODUCT_IMAGES_FINAL.zip"
$destination = Join-Path $repo "public\product-images\incoming"

if (-not (Test-Path -LiteralPath $repo -PathType Container)) { throw "Repository folder not found: $repo" }
if (-not (Test-Path -LiteralPath $zip -PathType Leaf)) { throw "Image ZIP not found: $zip" }
if (Test-Path -LiteralPath $destination) { throw "Import folder already exists. Review it before retrying: $destination" }

New-Item -ItemType Directory -Path $destination | Out-Null
Expand-Archive -LiteralPath $zip -DestinationPath $destination
Write-Host "Extracted image archive to: $destination" -ForegroundColor Green

$readmes = Get-ChildItem -LiteralPath $destination -Recurse -File |
  Where-Object { $_.Name -match '^README(\..*)?

## Execution rules
1. Audit first; make the smallest safe changes that satisfy the requirements.
2. Keep the existing Vercel project and domain; do not create another project.
3. Do not alter environment variables, credentials, Supabase policies or payment configuration without explicit need and approval.
4. Do not fabricate test results or claim live integrations work without testing.
5. Keep the dark-mode phase blocked pending boss feedback.
6. Report commit, deployment, routes changed, actual tests, Telegram test outcome, image status and remaining blockers.
 }
foreach ($readme in $readmes) {
  Write-Host "`n--- $($readme.FullName) ---" -ForegroundColor Cyan
  Get-Content -LiteralPath $readme.FullName
}

$files = Get-ChildItem -LiteralPath $destination -Recurse -File
Write-Host "`nStaged $($files.Count) files. Original ZIP was left untouched." -ForegroundColor Green
```

After extraction, the assets still need to be mapped to product SKUs and website sections before they replace live image references.

## Execution rules
1. Audit first; make the smallest safe changes that satisfy the requirements.
2. Keep the existing Vercel project and domain; do not create another project.
3. Do not alter environment variables, credentials, Supabase policies or payment configuration without explicit need and approval.
4. Do not fabricate test results or claim live integrations work without testing.
5. Keep the dark-mode phase blocked pending boss feedback.
6. Report commit, deployment, routes changed, actual tests, Telegram test outcome, image status and remaining blockers.


## Implementation log — 17 December 2026

### Completed in code / database
- Route contract confirmed: storefront `/shop`, catalogue `/shop/products`, product details `/shop/products/[slug]`; legacy `/shop/catalogue` redirects to the catalogue.
- Contact cards, Call/WhatsApp/Facebook/Email icons, homepage store-information placement, search routing and no-result WhatsApp assistance updated.
- Cart now has side-by-side website and WhatsApp order actions; the WhatsApp summary includes customer, item, delivery and payment details.
- Supabase delivery-zone records updated and verified: free pickup at Pocket Gate, KUET; KUET home delivery ৳50.
- Order status progress timeline, real page refresh, account copy/hierarchy and About statement colours updated.
- Telegram order message is edited with payment submission details rather than sending a separate payment-only alert. Dashboard status updates also preserve the submitted transaction details. Owner commands are implemented on both the legacy and `/shop` webhook endpoints; the override approval action is removed.
- Homepage statistics now use the live public stats RPC; admin dashboard shows completed orders separately.
- Added a `/shop/orders` index route that redirects customers to their account/order history.

### Verification
- Final production Vercel build reached READY after the latest Telegram-sync refinement; production aliases `kundu.tech` and `www.kundu.tech` are attached.
- Read-only browser audit passed `/shop`, `/shop/products`, `/shop/contact`, `/shop/about`, and `/shop/account` with no visible layout/runtime issues. A separate safe interaction test added and removed one local cart item, then confirmed the cart returned to empty.
- The `/shop/orders` index route now redirects signed-out customers to `/shop/account/login?next=%2Fshop%2Forders`; this passed the second browser audit.
- Telegram diagnosis found the webhook had `allowed_updates: ["callback_query"]`, which excluded slash commands. Both legacy and `/shop` webhook configuration routes now subscribe to `message` and `callback_query`; the owner command handler is mirrored at both webhook paths. Production token/chat/webhook-secret variable names are present. Existing ledgers show two previously sent order alerts and two older payment-only alerts.
- The webhook configuration must be registered once after deployment: in `/shop/admin/settings`, click **Configure commands + order buttons**. This authenticated owner-only action updates Telegram's allowed updates to include commands. A real Telegram message/command test has not yet been performed from the owner's signed-in session.
- Supabase delivery-zone update was verified by a follow-up read query. The public stats RPC was extended and verified: current aggregate result is 16 orders placed, 7 completed, 3 customers and 2 approved reviews.

### Still blocked / pending
- Product/project image replacement: waiting for the local ZIP to be staged so its README and exact image-to-SKU mapping can be inspected.
- Dark mode: deliberately on hold until boss feedback.
- Live Telegram end-to-end test after the owner configures the webhook once.
- Product/project image replacement after the ZIP is staged; dark mode after boss feedback.


### Latest follow-up changes
- Added a separate live **Orders placed** metric alongside **Completed orders**. The former increments when a valid non-cancelled order is created; the latter only increments after delivery is completed. This avoids inflating the completed count with unfinished orders.
- Updated the admin delivery-zone explanation to match the new KUET pickup/home-delivery options.
- Synchronized legacy root checkout/payment APIs with the `/shop` APIs so older callers also use the consolidated Telegram order message.

- The Telegram sync helper used by admin status actions now preserves the latest payment submission details while editing the original order message, so dashboard updates do not strip the transaction reference.
