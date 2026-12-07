# Professional Storefront Design Audit & Implementation Plan

## Researched references
- DigiKey (https://www.digikey.com/) — engineering-first catalog navigation, search, clear availability and utility.
- Adafruit (https://www.adafruit.com/) — maker-friendly editorial tone, category curation, authentic imagery and project context.
- Baymard components UX benchmark (https://baymard.com/ux-benchmark/collections/components-machinery) — industry-specific navigation, filtering, product detail and checkout heuristics.
- SparkFun (https://www.sparkfun.com/) — practical maker product and project storytelling. Take patterns only; no copying brand/layout.

## Identity to preserve
Warm paper / forest palette with terracotta accent, Georgia editorial headings, authentic project photos, student-friendly direct copy. Avoid neon gradients, glass effects and generic template styling.

## Audited scope
Routes/components inventoried from main commit d6c837f40fd3806a2b37b5e030b700152121bcb3: home, shop/catalogue, gallery, project/product details, account/cart/checkout, support/contact/about/feedback/reviews and global header/footer/styles.

## Findings
1. The global CSS is very large (~120 KB) with many hard-coded light colors; this makes coherent theme support difficult.
2. Brand identity and editorial structure are distinctive and should be preserved rather than broadly replaced.
3. Header lacked a theme control; search/account/cart should remain functional.
4. Arial body + Georgia display is workable but body stack can be improved with an Inter/system stack, keeping editorial serif.
5. Shop, gallery, cards, notices, filters and empty states include fixed light surface colors that require dark theme overrides.
6. Reduced-motion and consistent focus-visible styling need global rules.
7. Only authentic product/project images should be used; no fabricated testimonials or imagery.

## Implementation in branch
- Centralized surface and font tokens layered over existing styles.
- Accessible light/dark toggle in header; persisted user choice, OS preference fallback.
- Theme stylesheet with dark surfaces for shared storefront, catalogue and gallery components.
- Global focus-visible and reduced-motion rules.
- Preserve routes, business logic, APIs, product information and image assets.
- Branch/PR only; do not merge or deploy production.

## Verification requirements
CI should run typecheck, lint, tests and production build. Browser screenshots at desktop/tablet/mobile and interactions must be inspected; if screenshot tooling is unavailable, document that honestly. Test theme switch keyboard accessibility, persistence, contrast and overflow in both themes.
