# Kundu Electronics — Application Security Audit

**Assessment date:** 7 December 2026  
**Target:** https://kundu-electronics.vercel.app and connected Supabase project  
**Repository:** https://github.com/KaranJoyKundu/kundu-electronics  
**Assessment type:** source/configuration review plus safe production read-only checks  
**Overall score:** **82/100 — provisional**, not a penetration-test certification

## Executive summary

No confirmed critical or high-severity vulnerability was demonstrated during this assessment. The review found several strong controls: RLS is enabled on the inspected public base tables; anonymous table access to customer/order/payment/admin data is denied; customer order reads are ownership-scoped; guest order access uses a high-entropy HMAC-derived token; sensitive database functions use an empty search path and inspected operational functions enforce staff/admin role checks; checkout uses server-side validation and idempotency; and avatar uploads enforce a size cap, content-signature validation and a per-user rate limit.

Two hardening gaps were addressed in the implementation accompanying this report:
- A baseline Content Security Policy was added to the global response headers. It retains `'unsafe-inline'` for Next.js compatibility, so it is a baseline policy rather than a strict nonce-based CSP.
- The public email-domain verification endpoint now has a fail-closed limit of 20 checks per source IP per hour. The code passed CI, but its POST rate-limit response has not been load-tested against production; that test is reserved for staging.

The full npm dependency audit at the last completed main-branch CI run reported **one low-severity issue**: nested `minimatch@11.0.9` under `@typescript-eslint/typescript-estree`, advisory [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w), CVSS 3.7. The production dependency audit passed. A dry-run identified a non-major update to `minimatch@11.0.10` as available; this is a development-tool dependency. It has not been applied pending confirmation that the lockfile-only update leaves lint/typecheck intact.

## Scope and safe methods

Reviewed:
- Next.js route handlers and server-side Supabase clients.
- Admin principal checks and protected admin layout.
- Checkout validation, HMAC guest-order access, payment submission and selected database functions.
- Supabase RLS policies, anonymous/authenticated table grants and SECURITY DEFINER function configuration.
- Upload validation for customer avatars.
- Global security headers, public API input validation and production route responses.
- Git repository exposure for common `.env` and `.git` paths.

Safe production checks performed:
- Homepage and project pages returned HTTP 200.
- Public catalogue API returned HTTP 200.
- An excessive catalogue page value returned HTTP 400.
- A SQL-like search string was handled as ordinary search input; no injection was demonstrated.
- A random, non-existent order ID returned HTTP 404.
- `/.env` and `/.git/config` returned HTTP 404.
- Security headers included HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy and Permissions-Policy.
- No checkout POST, payment submission, order update, inventory mutation or customer-data change was attempted.

## Findings

### SEC-01 — Content Security Policy absent
- **Severity:** Medium (hardening gap)
- **Affected:** Global response headers / `next.config.ts`
- **Evidence:** The production response headers before this change contained no `Content-Security-Policy` header. Other baseline browser security headers were present.
- **Risk:** A browser-enforced CSP can reduce the impact of injected script, framing and resource-loading attacks.
- **Fix:** Added a baseline CSP: self-only default, no objects or frames, self-only forms/base, local images/fonts, and an explicit Supabase connect origin. Inline script/style allowances remain for framework compatibility.
- **Fix status:** Implemented and production verified. The deployed homepage and project/API responses return the expected CSP header.
- **Residual note:** Move to a nonce/hash-based strict CSP after a staging compatibility test.

### SEC-02 — Email-domain verification had no application rate limit
- **Severity:** Low
- **Affected:** `src/app/api/account/email-check/route.ts`
- **Evidence:** The previous handler validated email syntax and performed DNS MX resolution but did not call the shared rate limiter.
- **Risk:** Repeated unauthenticated requests could consume server/DNS resources.
- **Fix:** Added a fail-closed limit of 20 checks per IP per 3,600-second window using the shared database-backed limiter. Returns 429 when limited and 503 if the limiter is unavailable.
- **Fix status:** Implemented and passed CI. POST/rate-limit behaviour remains unverified because no staging POST test was run.

### SEC-03 — One low-severity dependency advisory in the full dependency tree
- **Severity:** Low
- **Affected:** Locked npm dependency tree / `package-lock.json`
- **Evidence:** The last completed GitHub Actions run reported 1 low, 0 moderate, 0 high and 0 critical advisories. The affected node is `node_modules/@typescript-eslint/typescript-estree/node_modules/minimatch`, version 11.0.9, affected range 11.0.6–11.0.9. The advisory is GHSA-3924-r96c-gp9w (CVSS 3.7). The production-only dependency audit passed. The full-audit job failed because it is configured to fail on any known advisory.
- **Risk:** The affected transitive or development dependency may contain a known low-impact issue. Production exposure was not reported by the production-only audit.
- **Fix:** A CI dry-run showed `minimatch` 11.0.9 → 11.0.10 as a compatible non-major update. No broad dependency upgrade was forced. Apply the targeted lockfile update only after running the full verification matrix.
- **Fix status:** Open pending exact advisory/package confirmation and fresh audit.

### SEC-04 — Strict CSP and full browser-flow verification remain incomplete
- **Severity:** Informational
- **Affected:** Production browser runtime and authentication-dependent flows
- **Evidence:** This assessment used unauthenticated read-only production requests and source/configuration inspection. No dedicated staging account or test account was available for full authenticated browser workflows.
- **Risk:** CSP compatibility, password reset/session lifecycle, admin action authorisation and upload behaviour cannot be fully proven from unauthenticated GET checks.
- **Recommended action:** Run the staging-only test matrix in the checklist below.
- **Fix status:** Not verified; requires staging test account and owner-approved test data.

## Control review

| Area | Result | Evidence / limitation |
|---|---|---|
| Authentication | Looks sound in reviewed paths | Supabase SSR session; server uses `auth.getUser()`; full login/reset lifecycle not tested |
| Admin authorization | Strong source-level control | Owner email SHA-256 allowlist plus protected `admin_profiles.role = admin`; protected layout redirects unauthorised users |
| IDOR / order access | No issue demonstrated | Account lookup filters exact order ID and customer user ID; guest lookup requires browser-held token hash |
| Database RLS | Positive | RLS enabled on inspected public base tables; policies scope customer rows to `auth.uid()` and staff/admin rows to role checks |
| Anonymous table grants | Positive | Anonymous SELECT/INSERT denied on orders, order items, payments, addresses, profiles, feedback, inventory, audit and admin tables; public catalogue uses controlled RPCs |
| SECURITY DEFINER functions | Positive in inspected functions | Functions use `SET search_path TO ''`; checkout and order/payment functions apply server-side validation or role checks |
| SQL injection | No issue demonstrated | Search RPC sanitises terms and uses parameterized Supabase RPC; no dynamic SQL observed in inspected functions; one SQL-like query returned ordinary search results |
| XSS | No confirmed issue | React rendering observed; broad whole-repository sink scan and authenticated content review still required |
| CSRF | Positive in inspected mutations | Shared origin allowlist is required for checkout/feedback/avatar mutations; no cross-origin mutation was attempted |
| CORS | No permissive CORS issue observed | No wildcard CORS response observed in sampled endpoints; full preflight matrix not run |
| E-commerce pricing | Positive source-level design | Checkout values are resolved server-side; database function snapshots/validates totals and stock; no real order was created to test |
| Quantity / stock | Positive source-level design | Quantity bounds, reservation logic and row locking are present in inspected functions |
| Payment replay | Positive source-level design | Manual payment function uses idempotency key/advisory lock, binds the key to the same order/method/phone/reference/amount, and compares amount to order total |
| Coupons | Not present / not applicable | No coupon table or redemption route identified in inspected public schema/routes |
| File uploads | Positive for avatar path | 2 MB cap, signature validation, per-user rate limit and owner-scoped reads; other upload paths need separate staging coverage |
| Secrets / Git exposure | No leak found in tested paths | `/.env` and `/.git/config` returned 404; source repo is intentionally public, so all committed code/config examples must remain secret-free |
| AI prompt injection | Not applicable in inspected application | No AI feature or model-backed prompt endpoint identified in reviewed routes |
| Security headers | Improved | HSTS, nosniff, frame denial, referrer and permissions headers present; CSP added in this change |
| Rate limiting | Mixed / improved | Shared DB-backed fail-closed limiter used by checkout/feedback/avatar; email check was missing a limit and is now covered |
| Dependencies | One low issue | Production-only audit passed; full dependency tree has one low advisory pending exact package review |

## Safe reproduction / verification steps

1. Open `/api/catalog/products?page=999999`; expected result is HTTP 400 with a generic validation error.
2. Open `/api/orders/00000000-0000-4000-8000-000000000001`; expected result is HTTP 404, with no order details.
3. Open `/.env` and `/.git/config`; expected result is HTTP 404.
4. Submit a SQL-like string to the public catalogue search query; it should be treated as literal search input and must not expose database errors or data.
5. After deployment, inspect the homepage response for `Content-Security-Policy`.
6. On staging only, call email-domain verification more than 20 times from one source IP within an hour; expect 429 after the configured limit. Do not run this load test against production.
7. On staging with two test accounts, verify account A cannot read account B's order and a random guest token cannot read any order.
8. On staging, submit invalid price/quantity/order/payment payloads; verify server-side rejection and no order/payment side effects.
9. On staging, upload a file with a spoofed MIME type, a non-image payload and an image larger than 2 MB; verify rejection and no stored object.
10. On staging, test admin pages and each admin mutation as a normal customer account and as the owner account.

## Prioritized remediation checklist

- [x] Add global baseline CSP.
- [x] Add rate limiting to email-domain verification.
- [ ] Confirm new CI typecheck/lint/tests/build and production dependency audit.
- [ ] Identify and resolve the one low-severity full-tree npm advisory if a compatible safe update exists.
- [x] Deploy and verify CSP on production.
- [ ] Run authenticated IDOR/admin tests with two staging test accounts.
- [ ] Run checkout pricing, quantity, idempotency and payment replay tests on staging without real payment rails.
- [ ] Verify upload MIME/signature, size, ownership and storage cleanup on staging.
- [ ] Complete XSS sink scan and content review across all admin/customer-rendered fields.
- [ ] Consider nonce-based strict CSP after staging compatibility checks.
- [ ] Reassess security score after the remaining authenticated tests.

## Score interpretation

**82/100 provisional.** Strong database access controls, server-side order/payment logic and upload safeguards raised the score. The score is reduced for the missing CSP before this change, the unrate-limited email-domain endpoint before this change, one low dependency advisory, and incomplete authenticated staging tests. This is a transparent engineering checkpoint, not a guarantee that the application is vulnerability-free.


## Deployment verification update

The changes were deployed to the production alias on 7 December 2026. The deployed build returned HTTP 200 for `/`, `/projects`, and `/projects/line-follower`; the line-follower page rendered LFR-T1, LFR-T2 and LFR-T3 with no catalogue-not-loaded message. The homepage displays the discount section and its empty state because the live database currently has zero genuine compare-at discounts. The CSP header was present on the homepage, project pages and sampled API responses. Safe negative checks remained as expected: invalid catalogue pagination returned 400, a random non-existent order returned 404, and `/.env` plus `/.git/config` returned 404. No orders, payments, inventory or customer records were modified.
