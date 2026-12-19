# Changelog

All upgrade work for the Kundu Electronics storefront, newest entries last.
Each entry lists what changed and the files touched.

## Setup
- Read the whole project. Stack: Next.js 16 (App Router), React 19, Tailwind CSS 4 plus hand-written CSS, Supabase (catalogue, orders, auth), Vercel crons.
- Root `/` is the kundu.tech portfolio; `/shop/*` is the Kundu Electronics storefront. All work targets `/shop/*`; the portfolio is untouched.
- Baseline `next build` passed before any change.
- Added `src/config/links.ts` (single product-link constant) and `src/config/features.ts` (switches and owner-editable content).

## Part 1: fixes
- **Dark mode default (fix 2).** `src/app/layout.tsx` runs a tiny script before first paint on `/shop` pages: dark unless the visitor chose light, choice stored in `localStorage` (`kundu-theme`). `theme-toggle.tsx` server snapshot is now dark. Light mode palette untouched.
- **Dark accent (fix 4).** `shop-upgrade.css` adds `--accent` tokens. Light keeps peach-orange (`#c65a3f`). Dark uses volt teal `#2dd4bf` (hover `#5eead4`, text on accent `#06201c`). Contrast on page `#191817` is 9.53:1, on cards `#242321` 8.44:1, button text on accent 9.16:1.
- **Card system (fix 1).** New `.kc-card` tokens (radius, padding, border, shadow, hover) and shared `ProductCard`. Home project slides, project cards and product cards now share equal-height rules and a 3:2 image ratio.
- **Header, search, account (fix 3).** `site-header.tsx` and `search-box.tsx` rebuilt for desktop and tablet only; phone rules untouched (new header controls are hidden at 700px and below).
- **Discount section (fix 5).** New `DealsSection` with sale badge, struck-through old price, savings chip and optional countdown. Hand-picked promotions moved to `src/config/promotions.ts`.
- **Product links (fix 6).** `src/config/links.ts` holds `SHOP_PRODUCTS_URL = https://www.kundu.tech/shop/products`. Header, mega menu, footer, search results, cards, carousel, deals, cart, reviews, gallery, project pages, 404 and the legacy `/shop/catalogue` redirect use it. Sitemap and robots use `SITE_ORIGIN`.

## Part 2: features 1 to 100
All 100 features in `FEATURES.md` were implemented in the order listed, in these groups: navigation and layout, product experience, search, conversion, trust, engagement and motion, language and accessibility, performance and SEO.
- New files: `src/components/shop/*`, `src/components/ui/*`, `src/lib/stores/list-store.ts`, `src/lib/i18n/dictionary.ts`, `src/config/{links,features,promotions,faq}.ts`, `src/app/shop/{faq,wishlist,bulk-order}`, `src/app/shop/{template,loading}.tsx`, `src/app/shop-upgrade.css`.
- Micro-interactions borrowed from the supplied list: number pop-in, icon swap, self-drawing check, error shake, input clear dissolve, skeleton and shimmer, dropdown morph, toast open/close, like pop, learn-more arrow. Skipped as gimmicky for a parts store: 3D tilt, confetti, gooey plus, avatar group hover, card stack hover, text reveal.

## Verification
- `next build`: passes. `tsc`: passes.
- `eslint`: remaining items are in files that were already like that (portfolio apostrophes, account avatar `<img>`, unused `featuredProducts` prop).
- `npm test`: 75 of 78 pass. 3 failures are older and unrelated (tests point to `src/app/admin/...` which lives at `src/app/shop/admin/...`, and `sales-log-sync`).
