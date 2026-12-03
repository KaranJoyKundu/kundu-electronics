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
- `/` — hero links to Projects and Support; project showcase; rotating catalogue picks; catalogue, project, contact and review links. The project showcase should be user-scrollable with no pause/play/previous/next controls.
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

## Known issues found during the first audit

- The admin fulfilment form currently exposes all four statuses regardless of the current status. The database RPC enforces a one-step progression, so selecting a later state (for example, Delivered before Shipped) fails with only a generic message.
- Both the Gmail owner account and the KUET student email hash are currently allowed to request admin sign-in and pass the server principal check. The owner explicitly wants only `kjkundu2006@gmail.com`.
- The homepage showcase currently auto-advances and renders Previous, Next, Pause/Play and dot controls instead of allowing natural horizontal scroll/swipe.
- The last overriding `.footer-brand span` rule uses the dark ink text colour on the dark footer background, making the Kundu Electronics wordmark inconsistent/low-contrast.
- Project cards already switch to one column at the mobile breakpoint, but the complete project page still needs defensive min-width/overflow rules around cards, kit grids, images and the bill-of-materials table to prevent clipping.

## Implementation sequence

- [x] Inventory App Router pages, API routes, shared components and the relevant order/Telegram/auth paths.
- [x] Identify the delivered-transition failure and the two-address admin allowlist.
- [x] Implement single-account owner authorization and accurate fulfilment next-step controls.
- [x] Add Telegram review acknowledgement and one-tap order/customer shortcuts, preserving secure callback checks.
- [x] Add pending labels to admin order transitions and specific success/error feedback for stale or blocked fulfilment actions; retain existing account, checkout, feedback and admin save confirmations.
- [x] Replace the homepage carousel controls/autoplay with natural horizontal scrolling.
- [x] Harden project page mobile sizing/overflow and correct the footer wordmark contrast.
- [ ] Run typecheck, lint, tests and production build through CI; inspect preview/production deployment status.
- [ ] Record exact changed routes, verification results and any environment-only manual checks below.

## Verification record

This section is updated with the final PR, CI and deployment results. External side effects that require the owner’s real Telegram chat, customer session or live wallet are not described as tested unless actually exercised.
