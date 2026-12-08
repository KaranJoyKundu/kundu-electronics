# Kundu Electronics — Storefront Quality & Growth Roadmap

Status: Implementation plan and phased delivery checklist  
Repository: KaranJoyKundu/kundu-electronics  
Production: https://kundu-electronics.vercel.app/  
Inventory source: https://docs.google.com/spreadsheets/d/1w3Go8MBqY072Zd069aID74fhCbhWwb7RFPyeO8HsByw/edit?gid=0#gid=0  
Default language: English; Bangla is optional  
Public Facebook identity: KunduElectronicsBD

This document records the complete scope requested by the owner. Deliver in reviewable phases, test each phase, and report any blocked or deferred work honestly.

## Non-negotiable engineering rules

1. Preserve checkout, payment verification, authentication, order creation, admin authorization, database security and existing business rules unless a separately reviewed change is required.
2. Never expose supplier/buying prices, credentials, private configuration or admin-only data.
3. Do not invent technical specifications, product availability, prices, reviews, customer counts, order counts or legal compliance.
4. Treat the linked Agent Feed as the stock source for this work. Match by Product ID/SKU, not product-name similarity. A blank or Not Recorded stock value is unknown, never zero.
5. Do not merge/erase product records or reassign orders/reviews without preserving identifiers and historical references.
6. No destructive production penetration tests, destructive SQL, or live-order test submissions.
7. Keep English as default. Bengali support must be additive and must not unexpectedly translate the default storefront.
8. Use KunduElectronicsBD consistently for the Facebook destination and public social identity.
9. Every customer-facing control must be keyboard accessible, labelled, mobile-friendly, and have loading/error/success states.
10. Build on the existing Next.js, React, TypeScript, Tailwind and Supabase architecture; avoid dependencies without a clear need.

## 1. Catalogue and inventory accuracy

### Reported catalogue issues to resolve
- P121 is labelled “7490 Decade Counter (duplicate)” while P120 is “7490 Decade Counter (original)”. Confirm physical distinction and selling-price/stock ownership before merging or hiding either record. Never silently combine inventory.
- P104 “10µF Electrolytic Capacitor” and P108 “10µF 25V Electrolytic Capacitor” should remain distinct unless evidence proves otherwise. Preserve P108's voltage rating.
- P116 is a combined “7812 Voltage Regulator IC (also 7805/7809/7808)” listing; P117 is “7809”. Split regulator SKUs into distinct pages only after confirming exact SKU, selling price, stock and physical part mapping. Do not allocate P116's existing quantity of 100 across four regulators without source data.
- Correct “Common Cathod 7-Segment Display” to “Common Cathode 7-Segment Display”.
- Correct “5mm LED , Red” spacing if that exact public listing is present.
- Normalize naming to part family / part number or value / rating / package or variant. Retain meaningful identifiers and units.
- Preserve Unicode engineering units (µF, Ω, °C) in display names. Slugs may use normalized ASCII equivalents (e.g. 10uf-25v-electrolytic-capacitor) but must not lose meaning.
- Review other feed typos without rewriting technical names speculatively.

### Agent Feed interpretation
The current sheet columns are Product ID, Product Name, Category, Selling Price (৳), Current Stock, Stock Status. Match by Product ID/SKU.
- In Stock: known quantity greater than zero.
- Low Stock: known small positive quantity; show “Only N left” when numeric count is present and current.
- Out of Stock: numeric zero; show unavailable state and a safe notify/enquiry path.
- Not Recorded or blank stock: unknown; never display “Only 0 left” or claim out of stock.
- Blank selling price: do not infer or overwrite a public selling price from this feed.
- Preserve large numeric quantities, including P091 and P141.
- The feed is a snapshot, not authorization to change checkout/payment logic.

### Inventory-dependent UI
- Display “Only N left” only when a reliable positive quantity is available.
- For zero stock, offer notify-me/enquiry or special-order only if the existing workflow supports it; do not promise restock dates without confirmation.
- For unknown stock, say “Contact us to confirm availability”.
- Checkout must revalidate stock server-side. If exact stock cannot be safely synchronized to the authoritative inventory table, show qualitative availability only.
- Document feed timestamp/refresh cadence and safe reconciliation procedure before automating future imports.

## 2. Product detail pages and SEO
- Optimize product hero images for mobile with Next.js image sizing and truthful sizes. Avoid requesting 3840px assets for phone layouts.
- Inspect intrinsic dimensions and source image padding before changing object-fit. Match container ratio to source rather than repeatedly toggling cover/contain.
- Complete technical sections only from verified manufacturer documentation or supplied reliable sources. Candidate fields: pinout, dimensions, input voltage range, electrical limits, interface, package contents and compatibility. Omit missing facts.
- Use unique product meta descriptions based on actual product, category, Bangladesh context and verified availability. Never claim “in stock in Khulna” when stock is unknown or zero.
- Add product-specific Open Graph metadata and an actual product image; review Twitter card metadata. Use Product structured data only with accurate public price/availability and canonical URLs.
- Check quantity input accessible name, associated label, min/max, keyboard support and screen-reader announcements. Keep quantity label distinct from price labels.
- Verify variants, discount display, cart controls, stock state and SEO metadata across representative products.

## 3. Homepage, trust and brand identity
- Display owner-provided cumulative business figures: 507 completed orders, 377 customers, 5 published reviews, 23 projects built. Label as cumulative/first-year figures, not live database counters.
- Improve shop-first discovery without discarding the project-workbench identity: make search and category navigation immediately discoverable.
- Add accessible touch/drag/swipe navigation to “From the catalogue”, including previous/next affordances and keyboard controls.
- Audit Shop Picks carousel for duplicate items; visual loop clones must be aria-hidden and removed from tab order.
- Verify every discount's previous price is a genuine documented prior selling price. Remove unsupported crossed-out prices.
- Standardize all Facebook references to https://www.facebook.com/KunduElectronicsBD. Search footer, contact, review, metadata, CTA, share and admin content for stale aliases.
- Add Terms and Conditions to footer alongside Privacy and Shipping & Returns. Owner must approve business-specific policy wording.
- Add Bengali as optional language while keeping English default. Do not expose incomplete translations, especially in checkout/legal content.
- Review public contact email; do not invent a domain mailbox.

## 4. Mobile-first experience across all routes
Audit and fix every public and authenticated page at narrow phone, large phone, tablet and desktop widths:
Home, shop, categories, product details, cart, checkout, order confirmation, order history/detail, account/profile, sign-in/OTP, support, contact, reviews, projects/project detail, privacy, shipping/returns, terms and admin screens.
Check shared header/navigation, search, category menus, product grids, filters, quantity controls, tables, forms, modals, dialogs, toasts and footer.
Remove horizontal overflow, clipped content, tiny touch targets, overlapping fixed/sticky controls, oversized whitespace, viewport-height traps and desktop-only interaction assumptions.
Use fluid spacing, readable type, comfortable touch targets, safe-area padding, correct viewport meta and stable layouts.
Test 320, 360, 390, 430, 768 and desktop widths. Include long product names, long addresses, Bengali glyphs, validation errors, keyboard-open states and slow connections.

## 5. Installable web app (PWA)
- Add manifest with app name/short name, theme/background colours, start URL, scope, display mode and correctly sized local icons.
- Add install guidance only where supported; avoid intrusive prompts.
- Verify HTTPS, standalone launch, icon rendering, update behavior and offline fallback.
- Add a service worker only with a deliberate caching policy. Never cache private account/order/admin API responses or payment/checkout responses. Do not let stale cached stock/prices mislead customers.
- Document browser limitations; test Android Chrome installation and iOS Safari Add to Home Screen.

## 6. Customer order reviews
- Show review action on order history/detail only for orders confirmed delivered/completed.
- Enforce eligibility on server, not only UI. Prevent duplicate reviews for same eligible order/customer.
- Keep submissions moderated/pending until approved if consistent with current review model.
- Validate rating, text length, ownership and order status. Rate-limit and prevent script injection.
- Show submitted/pending/published state. Keep private order data out of public reviews.
- If schema/RLS change is needed, provide a separate migration with rollback and policy review; do not silently alter production schema.

## 7. Facebook review/rating invitation
- Add polite, dismissible invitation after meaningful engagement, not on every visit or during checkout.
- Store dismissal/eligibility client-side without sensitive data. Apply frequency caps and accessibility/reduced-motion support.
- Yes opens exact Kundu Electronics Facebook page; Not now dismisses. Keep a persistent footer link.
- Do not claim customer has left a review or manipulate ratings.

## 8. Legal, accessibility and quality
- Publish Terms and Conditions only after owner approves actual policy wording.
- Keep Privacy and Shipping & Returns easy to find.
- Add optional Bangla localization only after translations are reviewed.
- Audit WCAG 2.2 AA basics: semantic headings, accessible names, focus, contrast, form errors, dialogs, keyboard navigation, reduced motion and touch targets.
- Maintain lint, typecheck, unit/integration tests and build. Add end-to-end coverage for customer journey and completed-order review eligibility.

## 9. Delivery phases and acceptance criteria

### Phase 0 — Documentation and source-of-truth review
- [ ] This roadmap committed.
- [ ] Confirm current database stock model and authoritative source.
- [ ] Reconcile every Agent Feed Product ID to live catalogue.
- [ ] Report missing/duplicate SKUs, blank quantities/prices and name mismatches.
- [ ] Confirm product identity before merge/split operations.

### Phase 1 — Safe catalogue cleanup and inventory presentation
- [ ] Correct confirmed typos and public internal labels.
- [ ] Resolve P121 duplicate only after verifying SKU/price/history references.
- [ ] Clarify P104/P108 without merging distinct voltage variants.
- [ ] Split regulator listings only after identifying four actual stock records.
- [ ] Add truthful stock wording only when source count is authoritative/current.
- [ ] Provide safe out-of-stock enquiry/notify path.
- [ ] Add tests for unknown vs zero vs low stock.

### Phase 2 — Product SEO, images and accessibility
- [ ] Correct responsive image sizes and source-ratio behavior.
- [ ] Unique product metadata, Open Graph image and product structured data.
- [ ] Quantity control accessible label and announcements.
- [ ] Verified technical specification additions only.

### Phase 3 — Homepage and trust
- [ ] Owner-provided cumulative statistics with period/context.
- [ ] Prominent search/category entry.
- [ ] Touch/drag carousel navigation and screen-reader-safe loop behavior.
- [ ] Verify discount reference prices.
- [ ] Standardize KunduElectronicsBD social links.
- [ ] Terms link and owner-approved terms copy.
- [ ] English default, optional reviewed Bengali.

### Phase 4 — Mobile redesign and PWA
- [ ] Responsive audit of every route and shared component.
- [ ] No horizontal overflow at supported mobile widths.
- [ ] Accessible touch controls and keyboard support.
- [ ] Manifest/icons/install flow.
- [ ] Safe caching excludes private and transactional data.

### Phase 5 — Order reviews and Facebook invitation
- [ ] Eligible delivered orders show review action.
- [ ] Server-side eligibility, ownership and duplicate protection.
- [ ] Moderation and customer-visible submission state.
- [ ] Frequency-capped, dismissible Facebook rating invitation.

### Phase 6 — Verification and release
- [ ] Lint, typecheck, tests and production build pass.
- [ ] Mobile viewport checks completed.
- [ ] Checkout, payment, auth and admin regression checks pass.
- [ ] PR includes summary, risks, migrations, test evidence and remaining follow-ups.

## 10. Known Agent Feed caveats

The feed contains blank prices for multiple SKUs and blank/unrecorded quantities for P062, P152, P155, P166, P182 and P197. These remain unknown. High quantities (e.g. P033 190, P091 5,000, P141 1,000) must remain numeric.
The feed lists P120/P121 and P116/P117 as separate IDs; names alone are not enough to safely merge or split inventory. Do not fabricate new stock rows for 7805/7808/7812.\n\nA full CSV reconciliation against the live inventory table found two discrepancies: P009 is named “65mm Blue Standard Plastic Wheel” in the sheet but “Yellow BO Motor (Good)” in the live catalogue (SKU mapping is therefore unsafe; its public stock is set to unknown in the migration), and P190 is 1 in the database but 0 in the sheet (the migration synchronizes it to zero because no quantity is reserved). Six feed rows have blank/Not Recorded stock and are left unknown. All other numeric stock quantities matched at reconciliation time.

## Change log
- Initial roadmap recorded from owner catalogue, product page, homepage, mobile, PWA, reviews, Facebook and localization requirements.
- Agent Feed sheet opened from owner-supplied Google Sheets URL; CSV export retrieved for all rows. Inventory mapping is by Product ID.


## Current PR implementation notes

- Added this roadmap as the governing implementation checklist.
- Added a safe PWA manifest and static-only service worker. Private account, admin, order, cart, checkout and API routes are deliberately excluded from caching.
- Added first-year owner-provided milestone figures (507 completed orders, 377 customers, 5 published reviews, 23 projects built), clearly labelled as cumulative rather than live counters.
- Added previous/next buttons and horizontal touch scrolling to the auto-rotating catalogue picks; auto-rotation pauses during pointer/focus interaction and respects reduced-motion.
- Added a delivered-order review link to the account order-history list; the existing order-detail page already had a delivered-order review action.
- Added a frequency-capped, dismissible Facebook invitation after 90 seconds on eligible public pages. It is suppressed on admin, account, order and checkout journeys and opens the KunduElectronicsBD page.
- Added a Terms & Conditions page and footer link. The page explicitly states that it is an operational summary requiring owner/legal review.
- Added product-specific descriptions, Open Graph/Twitter images and a public-safe inventory quantity RPC. The RPC exposes only available quantity for published products; it does not expose costs or other private inventory fields.
- Added catalogue corrections and redirects: archive P121 without deleting its historical record; correct P131 and P117 names/slugs; normalize P104/P108 slugs; reconcile P190 stock; mark P009 stock unknown until its SKU/product mismatch is resolved.
- Deferred regulator family split (7805/7808/7809/7812) until there are distinct verified SKU/price/quantity rows. P116 remains combined because the feed contains only one 100-unit stock row for that family.
- Deferred exact numeric stock display until the Supabase migration is applied; the UI only renders “Only N left” when the public inventory RPC returns a verified positive count.

## Additional owner-reported defects and implementation notes (2026-12-09)

- **Live inventory feed:** added a server-only sync endpoint that fetches the exact owner-provided Google Sheets CSV export, verifies SKU and product-name token similarity before updating, ignores blank quantities, preserves reserved quantities, and updates prices only when a numeric selling price is present. A dedicated service_role-only RPC is added in migration 202612090001_live_inventory_sheet_sync.sql. Scheduled daily at 00:10 UTC (06:10 Khulna time) via Vercel Cron; Vercel Hobby legacy cron frequency is daily, so changes to the sheet will reflect on the next scheduled run rather than instantly. Name mismatches (including known SKU mapping anomalies) are intentionally skipped and returned in run counts.
- **Customer sign-in:** removed DNS/MX preflight as a blocking gate; Supabase Auth now owns email address validation and OTP delivery.
- **Owner admin sign-in:** accepts Vercel edge IP from x-real-ip or the final proxy hop from x-forwarded-for; when neither is exposed, the owner-email limiter remains active through a shared fallback bucket. Owner allowlisting and server-side Supabase role checks remain unchanged.
- **Checkout:** customer-facing errors distinguish stale/non-orderable catalogue state, missing price, missing inventory state and unavailable option without exposing raw database internals. Cart messages no longer imply that an item is physically out of stock when the issue is a missing price or record.
- **Mobile viewport:** added dynamic viewport sizing, safe-area-aware max-height for overlays/dialog-like layers, narrower mobile gutters, and overflow containment across common cart/product/account/admin page layout classes.

- **Required release validation:** apply the new migration before invoking the sync endpoint; verify first sync counts and compare the spreadsheet with live stock/prices. A production owner login and real checkout still require manual end-to-end verification using the owner's inbox and a safe test order; no live order/payment was created during code changes.

### Live sync verification details
- First manual reconciliation through the same restricted RPC synced 173 SKU/name/quantity-safe products; 140 rows included a numeric selling-price update.
- Eight rows had blank/unrecorded stock and were left untouched. Five names failed the conservative similarity gate (P003, P117, P142, P188, P203); six feed IDs were not matched to a published product. These remain for owner/catalogue review.
- Post-sync live DB query verified zero published products with positive tracked stock, a confirmed selling price, and orderable=false. There are still 28 published tracked products with positive quantity but no confirmed selling price; these remain non-orderable on purpose and should be handled as price-on-request/enquiry listings, not falsely labelled as physically out of stock.
