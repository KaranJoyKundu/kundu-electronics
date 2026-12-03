# Launch status — 3 December 2026

## Release target

- Storefront: https://kundu-electronics.vercel.app
- Hosting: Vercel, Next.js production branch `main`.
- Canonical Vercel domain: `kundu-electronics.vercel.app` (verified).
- Supabase project: `tcapxmiroikbsozvucmt`, ap-northeast-1.
- Release PR: [#19 — Owner-only admin console and Telegram order controls](https://github.com/KaranJoyKundu/kundu-electronics/pull/19).
- Release branch: `feat/owner-only-admin-telegram-order-controls`.
- PR #19 was merged on 3 December 2026 as `20bc07ccb930104ae9249ee4d467ff94030c22aa`. The verified release is live at the canonical domain.

## Verified production data and configuration

- Checkout is enabled.
- 208 published products across 18 published categories.
- 49 published products have no confirmed selling price; none is orderable.
- Six published products have unknown availability; none is orderable.
- 155 published products are both priced and orderable.
- All 18 categories are published.
- bKash and Nagad are enabled and have customer instructions and the owner-configured receiving number.
- Payment remains manual: submitted transaction references are not proof of payment and are not auto-verified.
- Delivery options are now aligned in the checkout database and public policy:
  - Standard: 12–24 hours, ৳0.
  - Fast: 1–2 hours, ৳50.
  - Both estimates are subject to address, stock and shop confirmation; pre-orders follow the 7–14 day stock-drop estimate.
- Return policy asks customers to inspect before accepting delivery; change-of-mind returns/exchanges are not accepted after acceptance, without limiting rights that cannot legally be excluded.
- Live database currently contains six orders: three awaiting payment, two confirmed with verified payment, and one awaiting stock confirmation. Do not create test orders or alter these records during launch.
- Six existing order Telegram notifications are recorded as sent.
- One owner admin profile exists; no staff profiles exist. The owner-only admin migration is applied.
- The current database migrations include the customer account, order, payment, owner-only admin and Telegram callback changes.

## Release changes in PR #19

- Owner-only administrator sign-in; public/staff users cannot enter the admin console.
- Admin dashboard and operational controls for catalogue, inventory, orders, payments, reviews, categories and settings.
- Telegram inline order actions for stock, COD, manual payment review, fulfilment, delivery and cancellation.
- Telegram callback route validates Telegram's webhook secret and restricts actions to the configured owner chat.
- Payment-review notifications and a notification ledger.
- Privacy notice added and linked from the footer and sitemap.
- Support page now accurately reflects the configured delivery and return policies.
- Checkout delivery-zone records updated to the owner-approved 1–2 hour fast delivery window.

## Hosting and environment audit

The Vercel project contains the required production/preview configuration entries:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY` (server-only)
- `APP_HMAC_SECRET` (server-only)
- `NEXT_PUBLIC_SITE_URL`
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `TELEGRAM_WEBHOOK_SECRET` (rotated to a fresh random 256-bit value; server-only)

Sensitive Vercel environment values are redacted by the platform API and must never be copied into source control or exposed in the browser. New deployments are required to pick up environment changes.

The Supabase Site URL and production/preview callback URLs were configured earlier. The canonical production origin is `https://kundu-electronics.vercel.app`.

## Verification completed

- The ready Vercel deployment `dpl_HZV6R2LitpoUZ9vxSDUgtYbfN9uM` was assigned to `kundu-electronics.vercel.app` after the production deployment API hit Vercel's Free-plan limit of 100 deployments per day (retry after 24 hours). The public domain was fetched successfully after the alias change.
- GitHub Actions on the merged commit passed TypeScript, lint, all tests, production build, full dependency audit and production dependency audit.
- Vercel's production-deployment record still points at the previous `main` build; the live domain is currently aliased to the ready release deployment. After the Vercel deployment quota resets or the plan is upgraded, create a normal production-target deployment from `main` to restore the standard Vercel production deployment record.
- Public smoke fetches verified the homepage, shop, projects, cart shell, support, shipping/returns, customer login, admin login, privacy notice, robots.txt and sitemap.
- Unauthenticated `/admin` and `/admin/settings` requests are redirected to sign-in.
- Sitemap lists the privacy notice and published product pages; robots disallows admin, API, cart and order URLs.
- This is not a complete interactive Playwright or mobile visual audit. A non-destructive browser checkout walkthrough has not been completed.

## Owner actions still required for a fully operational launch

1. **Custom SMTP for customer email sign-in.** Supabase's built-in SMTP is intended for testing and only delivers to pre-authorized organization addresses. To send customer magic links/OTPs to arbitrary customer email addresses, create a transactional SMTP account (for example Resend, Brevo, Postmark or AWS SES), verify an allowed sender/domain, then enter its host, port, username, password and sender address in Supabase Dashboard → Authentication → SMTP Settings. Never put SMTP credentials in the browser or Git. Guest checkout remains available, but customer email sign-in/order-history access is not fully production-ready until SMTP delivery to an external address is tested.
2. **Register Telegram callbacks after production deployment.** Sign in as the owner, open Admin → Settings → Telegram order notifications, press **Configure order buttons**, then **Send test Telegram message**. This registers the production webhook. Confirm the message arrives in the configured owner chat. The bot token, chat ID and webhook secret must remain server-side.
3. **Verify owner sign-in in a normal browser.** Open `/admin/login`, request the owner magic link and confirm the protected dashboard, orders, payments and settings pages load. The owner profile is provisioned; this browser session has not been verified in this audit.
4. **Physically verify six unknown-stock items** and reconfirm current stock/low-stock counts. Keep unknown records unavailable until confirmed.
5. **Review 49 missing selling prices.** Do not invent prices; leave them unavailable until the owner approves customer-facing amounts.
6. **Confirm operating hours and warranty terms.** They are intentionally not invented or published. Contact the shop before visiting or asking about warranty coverage.
7. **Complete interactive desktop/mobile QA.** Test search, product detail, add-to-cart, cart, checkout, delivery selection, COD, manual payment submission, customer sign-in and order tracking without creating additional real orders.
8. **Optional account hardening:** Supabase Auth leaked-password protection is not available on this project's Free plan; enabling it requires a plan that includes the feature.
9. **Repository visibility:** the GitHub repository is currently public. If the owner still wants source-code privacy, change it in GitHub → Settings → General → Danger Zone → Change repository visibility → Make private. This does not affect the Vercel-hosted website.

## Operational safety

- Never expose `SUPABASE_SECRET_KEY`, `APP_HMAC_SECRET`, `TELEGRAM_BOT_TOKEN` or `TELEGRAM_WEBHOOK_SECRET`.
- Never publish purchase costs, margins, suppliers, private stock notes or source workbooks.
- Never mark a manual bKash/Nagad transfer verified without checking the actual receiving wallet.
- Do not modify existing orders, payment submissions or inventory to simulate a test.
- Do not promise delivery outside the configured estimates or confirmed address/stock availability.
- No known dependency vulnerabilities were reported by the passing npm audits; that does not prove there are no unknown vulnerabilities.
