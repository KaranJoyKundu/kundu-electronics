# Kundu Electronics — Storefront Improvement Plan

**Status:** In progress  
**Repository:** `KaranJoyKundu/kundu-electronics`  
**Production domain:** https://kundu.tech  
**Scope:** Storefront, catalogue, ordering, Telegram operations, customer experience and image assets.

> Dark-mode redesign is intentionally deferred until boss feedback. Existing backend configuration, payment credentials, Supabase policies and production secrets must be preserved.

## Route contract
- [ ] Keep the existing storefront homepage at `/shop`.
- [ ] Use `/shop/products` as the product catalogue landing page.
- [ ] Keep product details at `/shop/products/[slug]`.
- [ ] Preserve checkout, cart, account, order, admin and API compatibility.

## Phase 1 — Audit and safeguards
- [ ] Inspect current `main`, route structure, components, styling and integrations.
- [ ] Identify current search, cart, order, payment and Telegram flows.
- [ ] Identify relevant tests and build commands.
- [ ] Preserve Supabase, auth, payment, Telegram credentials and existing Vercel project.
- [ ] Record baseline build/typecheck/lint results.

## Phase 2 — Contact and search
- [ ] Replace combined Call/WhatsApp contact treatment with **Call Here**.
- [ ] Use **Get in touch** and the supplied Kundu Electronics description.
- [ ] Show `+880 1570 263442` with a direct Call action.
- [ ] Keep the contact page link at `/shop/contact`.
- [ ] Add recognizable icons/logos beside Call, WhatsApp, Facebook and other existing social links.
- [ ] Fix search **View all results**, preserving the search query.
- [ ] Improve no-results state and add a WhatsApp contact action prefilled with the search query.

## Phase 3 — Cart and delivery choices
- [ ] Replace the current delivery-speed selector with a professional delivery/pickup selector.
- [ ] KUET pickup: free (৳0), Pocket Gate, KUET, Khulna.
- [ ] KUET home delivery: ৳50, subject to address eligibility.
- [ ] Preserve existing Khulna-area options where supported and show eligibility at checkout.
- [ ] Make cart actions prominent and clear: **Order from Website** and **Order from WhatsApp**.
- [ ] Website action continues through existing checkout.
- [ ] WhatsApp action generates a readable order summary: items, quantities, prices, subtotal, delivery/pickup, fee, total, payment choice and customer details when available.
- [ ] Opening WhatsApp must not falsely create or complete a website order.
- [ ] Validate empty cart, unavailable stock and malformed order states.

## Phase 4 — Storefront information and images
- [ ] On `/shop`, place the store information block after product search/product discovery.
- [ ] Pickup: Pocket Gate, KUET, Khulna.
- [ ] Opening hours: Open 24/7.
- [ ] Payment: Cash on delivery, bKash, Nagad.
- [ ] Delivery: Khulna-area delivery options shown at checkout.
- [ ] At delivery: Check your order before accepting.
- [ ] Inspect the supplied ZIP README and map assets before replacement.
- [ ] Use responsive, optimized in-page image rendering; images should not unexpectedly open as raw downloads.
- [ ] Replace intended product/project/site images with the corresponding user-provided assets.
- [ ] Preserve filenames where useful; add appropriate dimensions, alt text, object-fit and fallbacks.
- [ ] Do not add unnecessary image credits for user-owned assets; retain legally required notices for third-party assets.
- [ ] Remove stale references only after verifying they are unused.

## Phase 5 — Customer-facing pages
- [ ] Improve order-status page hierarchy, timeline, status visuals and responsive layout.
- [ ] Rename **Refresh order list** to **Refresh page** and make it actually refresh.
- [ ] Ensure order status synchronizes across devices.
- [ ] Redesign `/shop/account` to match the storefront and clarify orders/profile/actions.
- [ ] Preserve authentication and account functionality.
- [ ] Correct the About-page colour treatment for: “Make common parts easier to get. Keep useful components close to campus, reduce waiting and shipping hassle, and make project work a little less stressful.”
- [ ] Check all updated pages on desktop and mobile.

## Phase 6 — Telegram order operations
- [ ] Diagnose why Telegram notifications currently fail.
- [ ] Trace order creation, payment verification, webhook/trigger paths, errors and duplicate delivery.
- [ ] Make one primary Telegram message per order containing order ID, customer/contact details, items, quantities, pricing, totals, delivery/pickup, payment method/reference and statuses.
- [ ] Update the existing order message for payment verification and status changes where Telegram supports editing; avoid separate payment messages.
- [ ] Add idempotency and safe retry behavior.
- [ ] Never lose an order if Telegram is unavailable.
- [ ] Add secure admin commands: `/start`, `/help`, `/dashboard`, `/orders`, `/order ORDER_ID`, `/pending`, `/reviews`, `/stats`, `/products`, `/inventory`, `/support`, `/refresh`.
- [ ] Restrict commands and actions to the authorized administrator/chat ID.
- [ ] Require confirmation for sensitive actions and log administrative changes.
- [ ] Expose only the minimum customer data needed in Telegram.

## Phase 7 — Statistics
- [ ] Ensure valid placed orders increment orders-placed statistics once.
- [ ] Keep placed and completed counts separate.
- [ ] Increment completed only when an order reaches completed status.
- [ ] Prevent duplicate counting on retries/repeated status updates.
- [ ] Keep website/admin statistics consistent.

## Phase 8 — Dark mode (HOLD)
- [ ] Wait for boss feedback; do not implement before it arrives.
- [ ] Then define cohesive colour tokens for backgrounds, surfaces, text, borders, controls, badges, status states and overlays.
- [ ] Check contrast, focus/hover/disabled/loading/error/success states and every storefront route.

## Phase 9 — Verification and deployment
- [ ] Run available lint, typecheck, tests and production build.
- [ ] Test route navigation, search, no-results contact, cart, delivery calculation and WhatsApp summary.
- [ ] Verify image mapping, rendering, fallbacks and mobile behavior.
- [ ] Test order status/account flows without placing unintended real orders.
- [ ] Test Telegram with a safe test order and verify one message per order plus message updates.
- [ ] Verify admin authorization and command safety.
- [ ] Verify order statistics and idempotency.
- [ ] Check console errors, broken links, image failures and horizontal overflow.
- [ ] Deploy only after checks pass; verify production afterward.

## Image archive handoff
The archive is on the user's Windows computer at:

`C:\Users\pc\KUNDU_PRODUCT_IMAGES_FINAL.zip`

The archive is not available to the cloud repository tools. At implementation handoff, provide a complete PowerShell command to copy/extract it into the local repository safely, preserve the original ZIP and README, and avoid destructive overwrites.

## Execution rules
1. Audit first; make the smallest safe changes that satisfy the requirements.
2. Keep the existing Vercel project and domain; do not create another project.
3. Do not alter environment variables, credentials, Supabase policies or payment configuration without explicit need and approval.
4. Do not fabricate test results or claim live integrations work without testing.
5. Keep the dark-mode phase blocked pending boss feedback.
6. Report commit, deployment, routes changed, actual tests, Telegram test outcome, image status and remaining blockers.
