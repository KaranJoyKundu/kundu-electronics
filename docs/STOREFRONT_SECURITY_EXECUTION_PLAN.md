# Storefront Improvements & Security Audit — Execution Plan

**Project:** Kundu Electronics  
**Target:** production website and connected Supabase project  
**Date:** 7 December 2026  
**Branch policy:** direct, fast-forward commits to `main`; no production data changes

## Requested outcomes

1. Add a polished homepage discount area showing up to six real discounted products. Each card links to its own product page and displays the product image, current price, previous price, percentage and savings. Never invent a compare-at price. Keep an honest empty state until genuine discounts are configured.
2. Fix project-kit loading on `/projects` and project detail pages, especially LFR-T1/T2/T3.
3. Supply a reusable agent prompt for auditing every published product's name, description, specs, image and SKU; document all mismatches first, then source the correct product image and verify it before changing anything.
4. Perform a safe, evidence-based application security review. Do not create orders, submit payments, alter inventory, modify customer records, or use real credentials.
5. Record findings, remediation, verification status and limitations here and in the security report.

## Execution checklist

- [x] Inspect current production and repository state.
- [x] Inspect catalogue RPC behaviour and confirm LFR-T1/T2/T3 exist in the published database catalogue.
- [x] Identify project-kit loading path that could query the wrong catalogue view.
- [x] Replace project kit lookup with the public, bounded catalogue RPC and explicit SKU filtering.
- [x] Build a homepage sale section that supports up to six genuine discounts and includes a no-active-discounts state.
- [x] Read current RLS policies, table grants and selected SECURITY DEFINER function definitions.
- [x] Probe public pages and safe read-only API cases; avoid mutations.
- [x] Add baseline Content Security Policy response header.
- [x] Add fail-closed rate limiting to email-domain verification.
- [x] Run CI typecheck, lint, tests and production build; production dependency audit passed. Full-tree audit still fails only for one low-severity development dependency advisory (documented in the security report).
- [x] Deploy the exact verified `main` commit `37ee8c4b330bba906ca9eabb8fcc0133269cf98f` to Vercel production.
- [x] Verify LFR-T1/T2/T3, homepage discounts empty state and CSP on the deployed site. Email-check POST rate-limit behaviour remains pending a safe staging test.

## Acceptance criteria

- Project detail pages render the matching published kit products and prices; no false “not loaded” message when the SKU is published.
- Homepage shows no more than six discounts; each compare-at price is strictly greater than the current price. If there are none, show a useful empty state rather than fabricated offers.
- Unauthenticated users cannot read private customer/order data or invoke privileged mutations.
- Security headers are present; rate-limited endpoints fail closed if the limiter cannot be reached.
- CI is green before the production deployment is treated as complete.

## Operational constraints

- Never put supplier purchase costs or private inventory data into public product output.
- Do not change live order/payment/inventory records as part of testing.
- Do not expose secret values in reports, commits, screenshots or chat.
- Mark anything requiring a signed-in test account, authenticated role, staging environment or external provider as **not verified**, not as passed.


## Deployment record

- **Production deployment:** `dpl_6eSwjXckCxdSL8fEfb1X3iAUL8a5`
- **Production domain:** https://kundu-electronics.vercel.app
- **Deployed commit:** `37ee8c4b330bba906ca9eabb8fcc0133269cf98f`
- **Vercel state:** READY; production alias assigned
- **CI application verification:** typecheck, lint, tests and production build passed
- **Production checks:** homepage 200; projects index 200; line follower detail 200; catalogue API 200; invalid catalogue page 400; random non-existent order 404; `/.env` and `/.git/config` 404; CSP present on all sampled responses
- **Discount data:** zero published products currently have `compare_at_price_bdt > price_bdt`; the homepage therefore displays the honest no-active-discounts state. The six-card layout is ready to populate when real discounts are recorded.
