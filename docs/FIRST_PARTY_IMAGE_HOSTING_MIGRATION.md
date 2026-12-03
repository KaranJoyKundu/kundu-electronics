# First-party image hosting migration plan

**Status:** Execution plan approved by the project owner; implementation follows this document.
**Baseline:** `e7404cc5b5739eb45eeca56878853fe7a11db24a`
**Target:** Every image rendered by the Kundu Electronics storefront is delivered from the Kundu Electronics deployment origin (same-origin `/` paths). External websites, supplier CDNs, GitHub raw URLs, expiring Supabase signed URLs, and arbitrary database image URLs must never be used as runtime image hosts.

## 1. Goals and non-goals

### Goals
- Make the deployed Kundu Electronics application the only runtime image origin for storefront imagery.
- Preserve the 211 supplied catalogue SKU images already checked into `public/product-images/originals` and the existing optimized previews/sprite.
- Use a deterministic, version-controlled local asset manifest keyed by SKU for every product card, search result, homepage pick, cart, product detail, and project BOM.
- Bring project artwork and Bee Biped gallery photos into the repository's `public/images/projects` tree; all project kit tiers reuse the same project asset.
- Keep attribution and rights evidence as metadata/documentation, not as runtime external image dependencies.
- Prevent future external image URLs through source checks, tests, and CI.
- Preserve existing Supabase catalogue data, order flows, admin upload functionality, and product-image records while stopping their signed URLs from reaching browsers.
- Document the architecture, asset inventory, import procedure, and rollback procedure.

### Non-goals
- Do not mirror arbitrary third-party assets without the owner-confirmed rights already recorded for the project.
- Do not remove external links that are navigation, citations, supplier/source attribution, payment, maps, social, or GitHub case-study links; the prohibition applies to image bytes loaded by the storefront.
- Do not delete the private Supabase `product-images` bucket or historical image rows during this migration. They remain an admin/source archive until a separately reviewed retention decision.
- Do not change product prices, inventory, order/payment behavior, admin permissions, or customer data.

## 2. Current-state findings

- The repository already contains the supplied original catalogue files for SKUs P001–P211 under `public/product-images/originals`, plus generated local previews and sprite sheets.
- `src/lib/product-image-paths.ts` is the existing local SKU-to-path manifest.
- `ProductPhoto` currently accepts arbitrary `imageSrc` and falls back to it; project kit imagery directly hotlinks MakerWorks Lab and Hackster.
- `ProjectArtwork` currently hotlinks Bee Biped images from GitHub raw, LFR from MakerWorks Lab, RC Speed Battle from Hackster, Drone from Instructables, and Soccer Bot from a local path.
- `src/data/storefront.ts` and `src/app/api/catalog/products/route.ts` generate signed URLs from Supabase Storage and expose them as product image sources.
- `next.config.ts` explicitly allows external GitHub raw images and Supabase signed-image hosts.
- The public gallery and product detail pages share `ProductPhoto`, so fixing that component and the catalogue data adapters is essential to cover all routes.

## 3. Target architecture

### 3.1 Asset layout
- Catalogue originals: `public/product-images/originals/{SKU}/...` (immutable source files).
- Optimized catalogue derivatives: existing `public/product-previews/{SKU}.webp` where present; otherwise serve the corresponding local original through the local path manifest.
- Project masters and display derivatives: `public/images/projects/{project}/{asset}.{webp|jpg|png}`.
- Brand/founder assets remain under `public/images/brand` and `public/brand`.
- A source/rights inventory records asset path, project/SKU, source owner, permission/license, and whether the file is an original or derivative.

### 3.2 Runtime rules
1. Every `ProductImage.src` must be a root-relative same-origin path beginning with `/` and must not begin with `//`.
2. SKU is authoritative for catalogue photography. Resolve SKU to the local manifest first. A database-provided `imageSrc` is never trusted as a runtime URL.
3. The public catalogue adapters do not call `createSignedUrls` for customer-facing image delivery. Supabase continues to store catalogue metadata and may retain private uploaded originals for staff workflows.
4. Project artwork uses local static imports/paths only. Bee Biped uses the owner's real project photographs; LFR, RC Speed Battle and Drone use original locally authored SVG illustrations where a verified owner-owned photo was not available. Kit SKUs map to their corresponding project artwork; explicit kit-specific local catalogue images may be used only where intentionally defined in the manifest.
5. The only browser image origin is the deployed site origin. No remote image optimizer patterns are required.
6. Missing local assets use an explicit branded fallback and are surfaced in tests; they do not trigger remote fetches.

### 3.3 Admin uploads
- Keep staff-only Supabase image uploads operational as an intake/archive workflow.
- Do not publish a Supabase signed URL from public product APIs or server-rendered product data.
- An uploaded image becomes public storefront media only after an owner/admin-controlled promotion step places a validated copy in the local asset pipeline and updates the manifest. This prevents private storage paths or temporary signed links from leaking to customers.
- Document this operational limitation clearly: repository-hosted assets are deployed with a Git commit; admin uploads remain private until promoted through the asset workflow.

## 4. Implementation phases

### Phase A — inventory and baseline
- Inventory every runtime image source in application code, data adapters, config, CSS, and generated manifests.
- Enumerate all local catalogue images and project-gallery assets.
- Capture the exact current main SHA and preserve it as rollback baseline.
- Complete this plan before changing runtime behavior.

### Phase B — first-party project assets
- Import the Bee Biped gallery photographs from the owner's portfolio repository into this repository.
- Replace remote project hero sources (Bee, LFR, RC, Drone) with locally stored project assets. Reuse owner-approved project assets where available; where no actual owner-owned source exists, create a clearly identified locally generated/illustrative project graphic rather than silently hotlinking an external photo.
- Soccer Bot stays on its locally stored WebP.
- Update every project-kit SKU mapping so LFR-T1/T2/T3 and RC-T1/T2/T3 use the same local project assets as their project pages.
- Confirm all project cards, project detail pages, gallery views, and kit pages reference only local paths.

### Phase C — catalogue delivery hardening
- Make the SKU manifest the only source of catalogue image paths.
- Remove arbitrary database `imageSrc` precedence from `ProductPhoto`.
- Update storefront server data, product detail data, API search responses, cart payloads, and any other public adapters to map SKU to local paths without signing Supabase object URLs.
- Retain the existing local original files and preview derivatives. Verify all 211 SKU paths resolve.
- Audit CSS backgrounds, Open Graph/social image metadata, favicons, account avatars, and any remaining `<img>`/Next Image sources.
- Proxy customer avatar bytes through the authenticated same-origin API so the browser does not request Supabase Storage directly.
- Proxy owner-only private product-image previews through an owner-authenticated same-origin API; never put a signed Storage URL into admin page HTML.

### Phase D — security and regression guardrails
- Add a test that recursively scans runtime source (excluding docs, test fixtures, external navigation links, and attribution/rights metadata) for external image hosts and rejects remote `src`, CSS image URLs, and image-domain allowlists.
- Add manifest integrity tests: every SKU path is same-origin and points to a committed file; every project asset path exists; kit mappings resolve.
- Add response-contract tests ensuring public catalogue APIs never return an absolute URL or a Supabase Storage URL in `images[].src`.
- Remove unnecessary `remotePatterns` from Next config.
- Preserve external source/license links as text links only.

### Phase E — documentation, verification, rollout
- Update README, project state, and a dedicated asset-hosting operations document.
- Run typecheck, lint, unit/security tests, full dependency audits, and production build.
- Inspect built output and source scans for remote image requests.
- Deploy the merged `main` commit to Vercel production, then verify the homepage, shop pages, every project page, all nine project kit tiers, product details, gallery, and representative API responses.
- Verify image response headers/content types and ensure each tested image URL uses the Kundu Electronics deployment origin.
- If production verification fails, roll back by promoting the previous known-good Vercel production deployment; do not delete historical media.

## 5. Acceptance criteria

- Zero external runtime image URLs in application code and customer-facing API/HTML/CSS.
- Zero browser-visible Supabase signed image URLs.
- All 211 catalogue SKU image paths resolve to committed local files.
- Every project image and Bee Biped gallery image is local.
- Project kit tiers reuse the matching project artwork.
- Public product image URLs are root-relative same-origin paths.
- All automated checks pass.
- Production homepage, shop, product, gallery, project, and kit pages return successfully and their image requests stay on the production site origin.

## 6. Rollback and recovery

- Baseline commit: `e7404cc5b5739eb45eeca56878853fe7a11db24a`.
- Keep all source files and the previous Supabase storage records untouched.
- A code rollback restores the previous manifest/data-adapter behavior from the baseline commit.
- A production rollback promotes the last known-good Vercel production deployment.
- Never bulk-delete Storage objects or catalogue image records as part of this change.

## 7. Operational rule for future images

New storefront images must be committed under `public/`, optimized, assigned a stable local path in the manifest, and covered by the asset integrity test. The admin intake workflow must not publish an external URL or temporary signed URL. Any exception requires an explicit code review and an update to this plan.
