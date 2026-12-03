# Storefront interaction audit and implementation plan

**Project:** Kundu Electronics  
**Base revision:** `a5553a81df42daefbc54372fb3e5864a6334ff29`  
**Branch:** `feat/complete-interaction-feedback-and-telegram-ops`  
**Purpose:** Make the storefront and owner console behave like a finished commerce product: every meaningful action has a clear result, state-changing actions are safe and explainable, and the mobile experience does not clip content.

## Interaction contract

1. **Every action has a result.** An action shows a pending/working label while it runs, then a visible success or error message in the relevant panel. Status messages use `role="status"` or `role="alert"`, remain close to the control, and describe what actually happened.
2. **Navigation follows completion.** A successful checkout lands on its dedicated order page. A successful account/admin mutation returns to the affected page with a specific saved/updated result. A failed mutation never displays a success message.
3. **State transitions are honest.** Order workflow controls expose only the next legal transition. Payment verification stays a manual human decision and an order cannot be marked delivered out of sequence.
4. **No silent buttons.** Navigation controls navigate, toggles update their setting, submit controls show pending and completion feedback, and destructive actions require clear confirmation.
5. **Mobile-first layout safety.** Cards, grids, media, and wide tables must be constrained to their parent; small screens must not lose half a card or create accidental page-level horizontal overflow.
6. **Accessibility is part of feedback.** Keyboard focus remains visible, buttons have descriptive names, and important messages are announced to assistive technology.

## Route and control inventory

### Public storefront
- `/` — hero links to Projects and Support; a five-project showcase that auto-advances every four seconds, makes each full card navigate to its project page, and links to Explore more projects; rotating catalogue picks with an Explore more items link below the list; catalogue, contact and review links.
- `/shop` — search, category/availability/price filters, sorting, pagination, product links and add-to-cart actions. Each add/update should expose cart feedback.
- `/products/[slug]` — product/variant selection, quantity and add-to-cart. Invalid or unavailable options must be explained; successful add must confirm the item and quantity.
- `/projects` — project detail cards, kit tier links, product add-to-cart controls and the Bee Biped bill of materials. Cards and nested media must stay within the mobile viewport.
- `/projects/[slug]` — project details, kit choices, contact/support and purchase links.
- `/gallery`, `/about` — internal navigation and gallery/brand content.
- `/contact`, `/support` — email/telephone/WhatsApp/support links must open the expected destination.
- `/feedback` — validated feedback submission; show a clear received state or an actionable error without losing entered text on failure.
- `/shipping-returns`, `/privacy` — navigation and readable policy content.

### Customer account and order journey
- `/account/login` — send the sign-in email and verify the one-time code; show sending, sent, invalid/expired, rate-limited and configuration states.
- `/account` — save profile/photo, add/edit/delete addresses, set a default address, sign out, and navigate to current/history orders and reviews. Every save/delete/default change needs a local success/error state.
- `/cart` — change quantities, remove items, select delivery and payment preferences, submit checkout, and submit a payment reference where applicable. Checkout success must move to the unique order page and clearly say the order was placed; validation/network failures must retain cart data.
- `/orders/[orderId]` — load/refresh order status and submit manual payment details. Payment submission confirms receipt but must not claim that payment is verified.
- `/orders/[orderId]/review` — submit a rating/review and show a clear submitted state; only delivered orders may enter the review flow.

### Owner console (single allowed identity)
- `/admin/login` — only `kjkundu2006@gmail.com` may request/verify an owner sign-in code. Admin routes and server actions must reject every other address even if it has a stale session or an admin-like profile.
- `/admin` — navigation and operational metrics.
- `/admin/orders` — review customer/order details, retry Telegram delivery, confirm stock, accept COD, cancel eligible orders, advance fulfilment and record COD collection. Fulfilment must offer exactly one valid next step. Show a precise result, and distinguish stale/invalid state from a service failure.
- `/admin/payments` — inspect sender/transaction reference and verify/reject only after checking the actual receiving wallet. Show the saved decision.
- `/admin/inventory` — configure tracking and adjust quantity with a reason; explain success/failure and preserve unknown stock as unknown.
- `/admin/products`, `/admin/products/[productId]/images`, `/admin/products/[productId]/variants` — create/update products, upload/set-primary/delete images, and create/update options. Every mutation should show a specific result and a pending state.
- `/admin/categories` — create/update category with saved/error feedback.
- `/admin/reviews` — approve/reject pending reviews and announce the moderation result.
- `/admin/feedback` — update private inbox status and announce the saved result.
- `/admin/settings` — checkout enablement, payment configuration, delivery zones, and Telegram webhook/test controls. Each save should say exactly which setting was saved; incomplete checkout prerequisites must be explained.

### Server/API actions
- Checkout creation is idempotent and creates the order before returning the customer to its order page; Telegram delivery must not block checkout.
- Order/payment/review/account APIs enforce origin, ownership/token, validation, rate limits and current-state rules.
- Telegram webhook accepts only the configured secret and the configured owner’s private chat/user; callbacks must call the same database transition rules as the console.
- Admin retry/test/webhook endpoints require the owner principal.

## Telegram order-control design

Every submitted order notification should include:
- A quick **Mark as reviewed** acknowledgement that confirms the owner has seen the notification without changing payment, stock, fulfilment or order status.
- **Open order** to jump directly to that order in the admin console.
- **Message customer** as a WhatsApp shortcut using the order phone number.
- Only the contextual state actions that are legal for the current record: stock confirmation/unfulfillable, COD acceptance, payment verify/reject, one-step fulfilment progression, COD collection after delivery, and a confirm-before-cancel path.
- After a state action, update the Telegram message with the actual current order state and fresh legal controls. A failed/stale action must not look successful.

## Findings from the first audit (resolved in this branch)

- The admin fulfilment form exposed all four statuses regardless of the current status. Resolved: the page now offers only the next legal step and gives a specific stale/not-ready result; database sequencing remains unchanged.
- Both the Gmail owner account and the KUET student email hash were in the original allowlist. Resolved: app login/server principal checks and the live database `has_store_role()` helper now allow only the owner Gmail hash (migration `20261203100552_restrict_store_admin_to_owner_gmail` applied and verified).
- The homepage showcase displayed unnecessary scroll/swipe instruction text and did not auto-advance reliably. Resolved in the follow-up: the instruction text is removed, the transform-based carousel advances every four seconds without hover/focus pauses, each whole project card is a single project link, and reduced-motion preferences are respected.
- The last overriding `.footer-brand span` rule used dark ink on the dark footer. Resolved: the footer wordmark now uses a light high-contrast colour.
- Project cards already switched to one column, but project sub-content also needed defensive sizing. Resolved in this branch: card/detail/kit/BOM containers receive `min-width:0` and max-width constraints, and wide BOM content scrolls inside its own wrapper.

## Implementation sequence

- [x] Inventory App Router pages, API routes, shared components and the relevant order/Telegram/auth paths.
- [x] Identify the delivered-transition failure and the two-address admin allowlist.
- [x] Implement single-account owner authorization and accurate fulfilment next-step controls.
- [x] Add Telegram review acknowledgement and one-tap order/customer shortcuts, preserving secure callback checks.
- [x] Add pending labels to admin order transitions and specific success/error feedback for stale or blocked fulfilment actions; retain existing account, checkout, feedback and admin save confirmations.
- [x] Remove the homepage scroll/swipe prompt and add four-second auto-advance to the scrollable project strip.
- [x] Harden project page mobile sizing/overflow and correct the footer wordmark contrast.
- [x] Run typecheck, lint, tests and production build through CI; inspect preview/production deployment status.
- [x] Record exact changed routes, verification results and any environment-only manual checks below.

## Verification record

### Delivered implementation

- **Owner authorization:** `src/lib/supabase/authz.ts`, `src/app/admin/login/actions.ts`, and live DB helper `public.has_store_role()` now allow only the SHA-256 allowlist entry for `kjkundu2006@gmail.com`. The Gmail owner profile must still have the `admin` role. The live Supabase migration `20261203100552_restrict_store_admin_to_owner_gmail` is applied; the deployed helper definition was queried and verified to contain only the Gmail hash.
- **Fulfilment:** `src/app/admin/(protected)/orders/page.tsx` shows the next legal step, not an unrestricted status selector. `src/app/admin/(protected)/actions.ts` maps out-of-order and readiness errors to distinct messages. The database's one-step sequence remains authoritative.
- **Telegram:** `src/lib/orders/telegram.ts`, `src/app/api/telegram/webhook/route.ts`, `src/app/api/checkout/route.ts`, and `src/app/api/admin/orders/[orderId]/telegram-retry/route.ts` add Mark as reviewed, a deep link to the exact admin order/details panel, and a WhatsApp customer shortcut when the phone number is valid. Acknowledging does not alter order state. Existing contextual stock/payment/COD/cancel/delivery controls remain state-aware and return actual post-action state. A customer tracker link is intentionally omitted because guest tracker access is browser-token bound and the owner’s Telegram session cannot impersonate the customer.
- **Action feedback:** `src/components/forms/pending-submit-button.tsx` supplies pending/disabled feedback to server-action forms for orders, payments, inventory, products, categories, images, variants, reviews, feedback and settings. Existing result panels report the saved/error outcome. Customer checkout/account/product/feedback forms already had result states and retain those flows.
- **Storefront and brand:** `src/components/home-project-showcase.tsx` is a swipe/scroll-snap project strip that auto-advances every four seconds, pausing during hover, focus and touch, and respecting reduced-motion preferences. The scroll/swipe instruction text is removed. `src/app/globals.css` adds responsive Projects/BOM overflow containment, clear result-panel styles and the light footer wordmark. `src/components/project-artwork.tsx` removes visible “reference photo”/“photo reference” wording while retaining the images.
- **Soccer Bot artwork:** `src/lib/project-photo-sources.ts` points to the locally bundled `/images/projects/soccer-bot.webp` asset. `src/components/project-artwork.tsx` uses it on the homepage and project page, while `src/components/product-photo.tsx` forces the same image for `SB-T1`, `SB-T2` and `SB-T3`, including product detail pages and catalogue cards.

### Automated verification

- GitHub Actions Windows CI run [#47083144358](https://github.com/KaranJoyKundu/kundu-electronics/actions/runs/47083144358) passed:
  - TypeScript typecheck
  - ESLint
  - Test suite (including Telegram quick-action and shortcut tests)
  - Production build
  - Full dependency audit
  - Production dependency audit
  - npm audit fix dry-run investigation
- The build checks validate compile and unit tests; they do not constitute a real authenticated owner login or a click in the live Telegram chat.

### Deployment and manual verification

- Pull request [#24](https://github.com/KaranJoyKundu/kundu-electronics/pull/24) contains the branch changes. At the time of this record, the feature branch is CI-green.
- Vercel is rejecting new preview/production deployments with its Free-plan daily deployment-rate limit (`api-deployments-free-per-day`). The current production deployment therefore remains on the previous release until Vercel's quota resets or the project plan is changed. No quota bypass was attempted.
- After the code deployment becomes available, the owner should sign in using only `kjkundu2006@gmail.com`, then test a harmless admin action and one Telegram order notification in the real private Telegram chat. Do not use a real payment verification unless the transfer has been confirmed in the receiving wallet.
- No customer order was created or changed during this implementation.

The audit and implementation are complete; the code rollout is waiting on the hosting provider's deployment quota. External side effects that require the owner’s real Telegram chat, customer session or live wallet are not described as tested unless actually exercised.


## First-party image delivery

All project artwork is served from committed local paths under `public/images/projects`. The catalogue uses the SKU manifest under `src/lib/product-image-paths.ts`; public data adapters do not issue signed Storage URLs. Customer avatars are delivered through an authenticated same-origin proxy. External links remain only for navigation and source/rights attribution, never for runtime image bytes.
