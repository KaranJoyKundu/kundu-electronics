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
- [ ] Run CI typecheck, lint, tests, production build and dependency audit for the new commit.
- [ ] Deploy the exact verified `main` commit to Vercel production.
- [ ] Verify the LFR kit cards, homepage discounts empty state, CSP and email-check behaviour on the deployed site.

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
