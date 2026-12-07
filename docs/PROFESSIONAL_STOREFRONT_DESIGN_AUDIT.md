# Professional Storefront Design Audit — PR #29

## Intent / safety
Feature branch only. This PR is reviewable and reversible; no main merge and no production deployment. Preserve product/catalogue correctness, authentication, cart, checkout, order APIs, real images and business content.

## Reference study (pattern inspiration, not brand/layout copying)
- DigiKey (https://www.digikey.com/): engineering-grade product discovery, practical taxonomy, search and availability.
- Adafruit (https://www.adafruit.com/): maker-first editorial content and authentic product/project imagery.
- SparkFun (https://www.sparkfun.com/): project context and grounded product storytelling.
- Baymard components UX benchmark (https://baymard.com/ux-benchmark/collections/components-machinery): search/listing/filter/detail and ecommerce usability heuristics.

## Scope inventoried
App Router pages from main commit d6c837f40fd3806a2b37b5e030b700152121bcb3: home, shop, gallery, projects and project detail, product detail, account/login, cart, checkout/order detail/review, support/contact/about/feedback/reviews/privacy/shipping, and admin login/dashboard/orders/payments/inventory/products/categories/reviews/feedback/settings/images/variants. Shared header/footer, search, cart state, CSS and artwork assets inspected.

## Design findings
1. Existing warm paper, forest/sage, terracotta and editorial serif identity is distinctive; preserve it. Avoid replacing it with common purple/blue gradients, neon, glass, or a boilerplate three-card template.
2. Existing CSS (~120 KB) has a large amount of fixed light-mode color literals, which creates contrast/inconsistency when applying a dark theme.
3. Decorative gradient/radial gradient backgrounds appear in non-photographic visual artwork. In dark mode they looked overly chromatic and did not suit the restrained palette.
4. Header had no theme control; a toggle must work with keyboard, be announced, and persist preference.
5. Theme startup should not flash light theme when a saved dark preference is present.
6. Common secondary page and admin form surfaces need matching tokens, not only home/shop cards.
7. Maintain real product/project photos and product descriptions; do not fabricate testimonials, customer counts, ratings, or content.
8. Global focus-visible and reduced-motion affordances should be consistent.

## Implemented on this branch
- Header light/dark mode toggle using moon/sun vector icons (not emoji), aria label/title/pressed state, stored preference in localStorage, and system dark preference fallback.
- Before-interactive theme initialization to apply saved/system preference before page hydration, reducing theme flash.
- Toggle state via external store custom event (avoids state-update-in-effect and keeps header display synchronized).
- Dark theme redesigned to a quiet graphite/charcoal base (#141816/#202522), softened sage/forest undertone and limited terracotta accent. Flat solid surfaces; no dark gradients/glows.
- Explicitly flattened .visual-glow, product-artwork, project-artwork and concept illustration canvases in dark mode.
- Added dark surfaces and readable text/borders for home/shop/catalogue/gallery, product cards, project/showcase, cart/checkout, account, support, feedback/reviews and admin form/table modules.
- Unified font stack (Inter/system sans for body; Georgia editorial display token retained).
- Global focus-visible treatment and prefers-reduced-motion rules.
- Palette-level WCAG contrast calculations: primary text on base canvas ≈ 15.6:1, muted text on base canvas ≈ 7.36:1, and dark button text on terracotta fill ≈ 5.70:1. These are color-pair calculations, not a claim of whole-page accessibility conformance.
- Existing routes, product info, image assets, API/data logic, cart/auth/checkout flows left unaltered.
- Added this audit trail.

## Dependency review note
- CI's full npm audit found one Low advisory (GHSA-3924-r96c-gp9w / CVE-2026-141514) affecting a dev-only nested minimatch 11.0.9 dependency. Registry metadata confirmed minimatch 11.0.10 is the fixed release. Updated the exact package-lock entry only; this is a patch-version lockfile adjustment and no direct package manifest or runtime dependency was added. Latest CI must confirm clean audit and regression checks.

## Quality assurance status (truthful)
- Source-level route and CSS inventory performed; dark-mode selector coverage added to common surfaces.
- GitHub Windows CI completed successfully on commit 15c0b731c5ffeb0a92dbbf8b9bff32e57a2df40b: typecheck, lint, test suite, production build, production dependency audit, and full npm audit all passed. The single low-severity minimatch finding was patched to 11.0.10 in the lockfile; final CI showed zero advisories.
- Vercel staging deployment for commit 15c0b731c5ffeb0a92dbbf8b9bff32e57a2df40b reached READY. Text-rendered smoke checks passed on Home, Shop (208 products / 9 pages), Gallery, Projects, About, and Support. Product/project image paths surfaced as same-origin optimized image URLs. This is route/content smoke verification, not visual screenshot testing.
- Live browser automation for clicking the theme toggle, desktop/tablet/mobile screenshots, and interaction/console QA was attempted, but its wallet balance was insufficient (-$0.248) and the run was rejected before starting. This means screenshot comparisons and actual in-browser contrast/overflow verification remain unverified, not claimed complete.
- No production data, payments, orders or admin state touched.

## Checklist for visual QA after wallet/access allows browser inspection
- [ ] Home at desktop, tablet, mobile; ensure project showcase, hero and product sections retain intentional hierarchy.
- [ ] Shop at desktop, tablet, mobile; filters, product cards, category links and controls.
- [ ] Gallery/project/product details at all three viewports.
- [ ] Account/cart/checkout/review/support/feedback and admin pages in both themes; no sensitive actions submitted.
- [ ] Toggle light↔dark, keyboard focus, persisted reload, OS preference when no stored value.
- [ ] Check contrast, text overflow, horizontal scrolling, image loading, browser console and accessibility labels.
- [ ] Capture before/after screenshots and patch any defects.


## Follow-up refinement requested (7 December 2026)
- Dark theme palette shifted from green-cast graphite to warmer neutral charcoal/taupe, while keeping the existing terracotta brand accent. Updated the core background, surface, border, text and muted tokens, plus key panel tones, so the dark mode relates more naturally to the light-mode paper/terracotta identity.
- Browser text selection now uses a soft terracotta tint rather than the default bright blue selection.
- Removed numbered/uppercase editorial label patterns from the homepage hero, the “Kundu Standard” three-column principles block, and the final support CTA. The principles grid was redundant, self-referential copy and is removed entirely. The hero kicker is now plain “Projects & Technical Support”; the final CTA now says what it offers directly.
- Removed the ornamental hero bottom rail with generic slash-separated labels.
- Homepage customer reviews now render only when actual approved reviews exist. The generic “No published reviews yet” and moderation filler state are hidden entirely; real review cards remain, with a straightforward “Customer reviews” heading.
- Source checks confirmed the old numbered labels, principles section and empty review placeholder strings no longer occur in these homepage components. Run CI and staging smoke verification on this follow-up head before reporting.


## Restoration follow-up (7 December 2026)
- User clarified that removing complete homepage sections was unwanted. Restored the three-principle content area, re-presented under the useful heading “What you can expect” and a short factual supporting line. The principles content remains factual: verified product details, approved selling prices, and manual payment verification; no false business promises were introduced.
- Restored the hero bottom context rail in a restrained form with natural separators, without the old shouty slash-separated style.
- Restored the homepage customer reviews section shell and its link, while continuing to show review cards only when real approved reviews exist. Empty-state filler (“No published reviews yet” / moderation sentence) remains intentionally omitted per the prior concern about meaningless copy.
