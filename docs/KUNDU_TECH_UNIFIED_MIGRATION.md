# Kundu.tech + Kundu Electronics — Unified Vercel Migration

**Status:** Migration specification / execution checklist. This document does not claim that routes have already been moved.
**Target:** Keep the existing Kundu Electronics Vercel project and its production configuration as the single deployment for `kundu.tech`.
**Safety rule:** Preview first. Do not merge to `main`, change production aliases, or change domain ownership until the preview has passed the acceptance checks and the owner approves production cutover.

## Clarification from the owner (latest instruction takes precedence)

The final instruction is to put **every Kundu Electronics business route under `/shop`**. This supersedes the earlier alternative that proposed leaving `/products`, `/cart`, `/account`, and `/admin` at the domain root. Those root paths are reserved for portfolio routing or future portfolio content; the business equivalents must live under `/shop`.

Therefore the intended business paths include `/shop/products/**`, `/shop/cart`, `/shop/checkout`, `/shop/account/**`, `/shop/orders/**`, `/shop/admin/**`, `/shop/projects/**`, `/shop/contact`, `/shop/about`, `/shop/gallery`, `/shop/reviews`, `/shop/support`, `/shop/feedback`, `/shop/privacy`, `/shop/terms`, and `/shop/shipping-returns`. Business APIs and auth callbacks are also namespaced under `/shop` when safe, with temporary compatibility handlers for third-party callers.

## 1. Agreed outcome

One Next.js application and one Vercel project:

- `https://kundu.tech/` — engineering portfolio homepage.
- `/projects`, `/projects/[slug]`, `/about`, `/contact`, `/achievements` — portfolio routes.
- `/shop` — Kundu Electronics business homepage / store entry point.
- `/shop/catalogue` (or the agreed catalogue route) — complete product catalogue if it remains a distinct page.
- `/shop/products/[slug]` — product detail pages.
- `/shop/projects` and `/shop/projects/[slug]` — business project showcase, if retained separately from portfolio projects.
- `/shop/about`, `/shop/contact`, `/shop/gallery`, `/shop/reviews`, `/shop/feedback`, `/shop/support`, `/shop/privacy`, `/shop/terms`, `/shop/shipping-returns` — business information pages.
- `/shop/cart`, `/shop/checkout`, `/shop/account`, `/shop/orders`, `/shop/admin` — commerce and operations.
- Business API endpoints should be namespaced under `/shop/api/*` where technically safe. Existing external callback/webhook paths must remain compatible until their providers and configuration have been updated and verified.

The public business brand remains **Kundu Electronics**. Do not expose supplier/buying prices, secrets, service-role credentials, or private operational configuration in client code or public repository content.

## 2. Repositories and deployment ownership

- Portfolio source: `KaranJoyKundu/kundu`.
- Business source and production-connected application: `KaranJoyKundu/kundu-electronics`.
- Final deployment project: the existing Kundu Electronics Vercel project (the project currently serving the commerce site).
- Production domain: `kundu.tech` and `www.kundu.tech`, already attached to the business Vercel project.

The portfolio Vercel project is only a source/preview reference during migration. Do not transfer the custom domain to it, create a second production deployment owner, or use a fragile cross-project proxy as the final architecture.

## 3. Confirmed business route inventory

The current business application contains these route families, all of which must be accounted for:

| Current route | Intended route |
|---|---|
| `/` | `/shop` |
| `/about` | `/shop/about` |
| `/contact` | `/shop/contact` |
| `/projects` and `/projects/[slug]` | `/shop/projects...` (business showcase only) |
| `/shop` | Decide whether this becomes `/shop/catalogue` or is integrated into the new `/shop` landing page |
| `/products/[slug]` | `/shop/products/[slug]` |
| `/cart` | `/shop/cart` |
| `/account`, `/account/login` | `/shop/account...` |
| `/orders/[orderId]` and review routes | `/shop/orders...` |
| `/admin/**` | `/shop/admin/**` |
| `/feedback`, `/gallery`, `/reviews`, `/support` | `/shop/... ` |
| `/privacy`, `/terms`, `/shipping-returns` | `/shop/... ` |
| `/auth/callback` | `/shop/auth/callback` plus temporary compatibility handling |
| `/api/**` | `/shop/api/**` where compatible; legacy aliases retained for external integrations during transition |
| `/robots.txt`, `/sitemap.xml`, `/manifest` | Rebuild for the combined domain and canonical URLs |

Current API families include account/avatar and email-check, admin orders/product-image/Telegram operations, catalog/cart/products/search, checkout, cron inventory and sales-log sync, feedback, orders/claim/payment/review, and Telegram webhooks. Every route handler, caller, scheduled job, and external integration must be inventoried before relocation.

## 4. Portfolio integration

Bring the approved portfolio implementation from `KaranJoyKundu/kundu` into the business repository without replacing commerce configuration.

- Copy the portfolio page components, content, fonts, images, and required dependencies.
- Preserve the approved redesign and its responsive behavior.
- Integrate portfolio navigation and footer at the root.
- Use a dedicated nested `/shop` layout for Kundu Electronics navigation/footer and business metadata.
- Keep portfolio global CSS from leaking into the store. Scope styles, use CSS layers/namespaces where appropriate, and explicitly test shared primitives.
- Merge root metadata carefully: `metadataBase` should be `https://kundu.tech`; each route family needs accurate title, description, canonical URL, Open Graph and robots behavior.
- Reuse project content only where the portfolio and store showcase are intentionally the same. Do not duplicate conflicting pages or overwrite business project/product data.

## 5. Route migration implementation

Preferred implementation is a real App Router route move, not a set of broad rewrites:

1. Start from the latest approved portfolio commit and the current production business baseline; record both SHAs.
2. Create a new migration branch from the current business baseline, preserving the existing backup branch.
3. Move business page route segments under `src/app/shop`, preserving route groups, server/client boundaries, loading/error/not-found files, metadata, and dynamic params.
4. Resolve the existing `/shop` catalogue conflict: make `/shop` the business landing page and move the existing catalogue page to `/shop/catalogue` unless the current design makes a combined landing/catalogue clearly better.
5. Move internal API routes under `src/app/shop/api` only after updating every internal caller and validating Next.js route handler behavior.
6. Retain temporary legacy API endpoints for provider callbacks, webhooks, cron jobs, and any clients that cannot be switched atomically. These aliases must delegate to shared handler logic, not duplicate business logic.
7. Move the auth callback to `/shop/auth/callback`; preserve the old callback as a compatibility handler during the transition.
8. Update all internal `href`, `Link`, `router.push/replace`, `redirect()`, `revalidatePath`, fetch URLs, form actions, metadata, email links, and generated Telegram links.
9. Update middleware/proxy matchers and authorization checks so customer and admin protections remain identical under the new prefix.
10. Update sitemap, robots, manifest, canonical URLs, structured data, and internal search indexing.
11. Preserve existing image paths unless there is a specific reason to move assets. Confirm every product image and upload path continues to resolve.
12. Keep the existing Supabase project, database, buckets, policies, and secrets. This is a web routing/repository consolidation, not a backend/data migration.

## 6. Commerce functionality that must not regress

The migration must preserve and test:

- Product catalogue, search/typeahead, categories, product details, availability, stock display, project kits, and cart persistence.
- Guest checkout and account login/OTP flows.
- COD, bKash and Nagad manual payment instructions, transaction ID/reference capture, and cashout-fee messaging.
- Order creation, customer order history across devices, order detail pages, payment submission, review submission, and delivered-order review prompts.
- Admin access restricted to the authorized owner account; all protected admin pages and server actions.
- Inventory, product and image management, payment confirmation, order status updates, settings, feedback and reviews.
- Telegram order notifications, inline admin actions, retry/test functions, webhook verification, and customer status synchronization.
- Scheduled inventory and sales-log sync jobs.
- Supabase auth redirects, email OTP templates, storage uploads, RLS, and server-only secret handling.
- Existing error states, toasts, loading states, mobile navigation, and responsive layouts.

Do not use real customer orders or trigger real payment/Telegram side effects during preview testing. Use a dedicated test record/account or a controlled dry-run path.

## 7. External integration and configuration checklist

Before switching any external URL, inspect and document the actual configured values for:

- Supabase Auth Site URL and Redirect URLs, including `https://kundu.tech/shop/auth/callback` and the Vercel preview callback.
- Telegram bot webhook URL and webhook secret/token validation. Update webhook registration only after the new route is deployed and verified; keep old route live during cutover.
- Vercel Cron configuration and any third-party scheduler URLs for inventory and sales-log sync.
- Email templates and links that currently point to business pages or auth callbacks.
- Allowed origins, CORS, CSP, image remote patterns, storage upload policies, and any OAuth redirect allowlists.
- Environment variable names and preview/production scope. Copy configuration only within the same existing Vercel project; never put values in this document or Git.

No secret values should be committed. If an external provider requires a manual dashboard change, record the exact setting and the point in the cutover when it must be changed.

## 8. Compatibility and redirects

After the new routes work, add explicit permanent redirects for old public business pages:

- `/about` → `/shop/about`
- `/contact` → `/shop/contact`
- `/products/:slug` → `/shop/products/:slug`
- `/cart` → `/shop/cart`
- `/account/:path*` → `/shop/account/:path*`
- `/orders/:path*` → `/shop/orders/:path*`
- `/admin/:path*` → `/shop/admin/:path*`
- Other old business routes to their exact new equivalents.

Do not redirect portfolio routes such as `/projects`, `/about`, or `/contact` to the store after the portfolio takes ownership of them. The business versions live under `/shop`.

Do not blindly redirect old `/api/*` endpoints: some clients and integrations require a response rather than a browser redirect. Keep explicit compatibility route handlers until each consumer is confirmed migrated.

## 9. Preview and acceptance gates

The preview must be deployed from the migration branch on the existing business Vercel project, with Preview environment variables. Production aliases and custom domains must remain untouched.

### Build and static checks
- Clean install using the committed lockfile.
- TypeScript typecheck, lint, unit tests, integration tests, and production build.
- No missing modules, route collisions, invalid metadata, or unintended static/dynamic rendering changes.
- Inspect generated route manifest and verify every required path exists.

### Browser smoke tests
- Root portfolio homepage and each portfolio route.
- `/shop` landing and catalogue, product detail, search, cart.
- Checkout UI through a safe test/dry-run path.
- Login/OTP callback and account.
- Orders and review pages using test fixtures.
- Admin login and authorization denial for non-owner users.
- Admin orders, inventory, payments, products, settings, feedback and image uploads.
- Business contact, about, gallery, reviews, support, policies.
- Mobile layout and navigation at common phone widths.
- No broken images, fonts, icons, links, console errors, or unexpected 404s.

### Integration tests
- Supabase auth redirect and session persistence.
- Order/payment status transitions using test data only.
- Telegram webhook signature/secret validation and dry-run processing.
- Cron endpoint authentication and safe execution.
- Customer order status consistency across sessions/devices.
- Storage uploads and access controls.

### SEO and performance
- Canonical URLs point to `https://kundu.tech` with the correct `/shop` prefix.
- Sitemap contains both portfolio and business routes without duplicates.
- Robots policy does not accidentally expose admin/private endpoints.
- Metadata and social previews are correct for both site sections.
- Check mobile performance, image optimization, and no global CSS regressions.

## 10. Production cutover and rollback

Production cutover is a separate, explicitly approved step:

1. Confirm the migration PR is green and preview acceptance is signed off.
2. Verify the safety branch still points to the untouched pre-migration business baseline.
3. Confirm Supabase redirect allowlists, Telegram webhook, cron URLs, and email links are ready.
4. Merge the migration into the existing business repository's `main` only after approval.
5. Confirm the existing Vercel project deploys the merged commit and that `kundu.tech` remains attached to it.
6. Run a short production smoke test covering portfolio, store, auth, catalogue, cart, checkout readiness, customer orders, and admin access.
7. Monitor Vercel logs, Supabase auth/errors, Telegram delivery, and checkout/order creation.

Rollback: revert the migration merge commit or redeploy the known-good pre-migration production deployment. Do not delete the safety branch, old callback handlers, or old API compatibility endpoints until the new production flow has been stable and verified.

## 11. Current execution record

- [x] Agreed architecture and route ownership recorded.
- [x] Existing business route/API families inventoried from the repository tree.
- [x] Existing safety branch identified: `backup/main-before-kundu-shop-migration-2026-12-17`.
- [ ] Copy and integrate the approved portfolio source into the business repository.
- [ ] Move all business pages and supporting route files beneath `/shop`.
- [ ] Resolve current catalogue `/shop` route conflict.
- [ ] Namespace APIs and add compatibility handlers for external callers.
- [ ] Update links, redirects, callbacks, middleware, metadata and SEO.
- [ ] Run automated checks and preview browser/integration tests.
- [ ] Deploy preview on the existing business Vercel project.
- [ ] Owner reviews and approves preview.
- [ ] Production cutover (separate approval required).

**Important:** A documentation commit, branch creation, or successful build alone is not completion of the migration. Completion requires the routes and integrations to work on the existing business Vercel preview and the acceptance gates above to pass.
