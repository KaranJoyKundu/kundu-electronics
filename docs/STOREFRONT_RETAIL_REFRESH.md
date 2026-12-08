# Kundu Electronics storefront refresh

Date: 7 December 2026  
Scope: customer-facing presentation, copy and catalogue display only. No database schema, authentication, checkout, payment validation, order handling or inventory records were changed.

## Homepage and storefront changes

- Reordered the homepage around product discovery: category shortcuts, in-stock products, genuine discounts when available, project kits, ordering information, reviews only when approved reviews exist, and contact details.
- The global header search remains prominent. Category shortcuts search for ICs, transistors, capacitors, resistors, sensors, batteries, modules and tools.
- Moved the project showcase below the shop content.
- Homepage product cards show a local product image, product name, price, stock state and add-to-cart action. Products without a published price are excluded from homepage picks.
- Discount sections render only when there are genuine discounted products. Reviews render only when real approved reviews exist.
- Shop cards now include add-to-cart or enquiry-cart actions, price and availability.
- Replaced internal wording with customer-facing language, removed the numbered principle cards and removed all-caps eyebrow labels from the visible presentation.
- The repeated carousel row already has `aria-hidden="true"` and `inert`; assistive technology receives the first product row only.
- Product names and search suggestions normalize em dashes to commas at the presentation boundary. Database values are unchanged.
- Footer includes the public address, phone, opening hours, payment options from the public checkout configuration, Facebook and the existing public email.

## Catalogue data hygiene report

Read-only snapshot of the public catalogue API: 208 published products across 18 categories.

### Names containing “duplicate”

| SKU | Published name | Action |
|---|---|---|
| P121 | 7490 Decade Counter (duplicate) | Reported only. Not deleted or renamed. |

### Products with no published selling price

These products currently display “Price on request” in the public catalogue. They remain available in the Shop, but are excluded from homepage product picks and discount merchandising.

| SKU | Product |
|---|---|
| P006 | N20 Gear Motor 6V 300 RPM (metal / cheap) |
| P007 | N20 Gear Motor 6V 600 RPM |
| P008 | N20 Motor with Encoder |
| P012 | GA37-555 Metal Gear Motor |
| P043 | MQ-2 Gas Sensor |
| P055 | BMP180 Pressure/Temperature Sensor |
| P056 | TTP223 Capacitive Touch Sensor Module |
| P059 | Fingerprint Sensor (R305 / GT521F32) |
| P061 | VS 1838 IR Reciever Module |
| P069 | 28BYJ-48 + ULN2003 Stepper Driver 5V Stepper motor |
| P073 | MT3608 2A DC-DC Boost Converter Module |
| P076 | BMS Board 3S (20A) |
| P077 | BMS Board 3S (10A) |
| P090 | AO3400A MOSFET |
| P108 | 10µF 25V Electrolytic Capacitor |
| P109 | Electrolytic Capacitor Assorted Kit 100pcs |
| P117 | 7809 |
| P123 | NE555 Timer IC |
| P126 | LM317 Adjustable Voltage Regulator IC |
| P128 | LM358 / LM324 Op-Amp |
| P140 | Ir remote |
| P142 | 5mm LED, White |
| P143 | 5mm LED, Yellow |
| P144 | 5mm LED, Blue |
| P145 | 5mm LED, Purple |
| P146 | 5mm LED, Green |
| P155 | Rotary Encoder |
| P163 | XT60 Connector 3s |
| P166 | Zip-Ties (pack) |
| P168 | Screw Terminal Blocks (2-pin, 3-pin) |
| P169 | JST Connectors (PH2.0 / XH2.54) |
| P170 | DC Barrel Jack 5.5mm/2.1mm (male + female) |
| P171 | Full Wire Kit |
| P176 | NEO-6M GPS Module with Antenna |
| P178 | IR Remote Control Kit with TSOP1738 Receiver |
| P180 | SIM800L GSM/GPRS Module |
| P188 | Lipo Battery charger |
| P191 | 3S 35C High-Discharge LiPo Battery |
| P196 | Solar Panel 5V-6V |
| P198 | Helping Hands Soldering Station with Magnifier |
| P199 | Digital Multimeter Probes Set |
| P201 | Hot Glue Gun (small) |
| P202 | Soldering Iron Kit (Adjustable 60W, Shared) |
| P203 | Soldering Iron Kit (Adjustable 60W, Personal) |
| P204 | Solder Wire 0.8mm/1mm Rosin Core (roll) |
| P205 | Flux Pen / Paste |
| P206 | Desoldering Pump / Wick |
| P210 | 3W 4Ω Speaker (large) |
| P211 | DFPlayer Mini |

Total: 49 products with no published price in the catalogue snapshot.

## Bulk pricing units requiring owner confirmation

The current catalogue does not state consistently whether the listed price is per piece or per pack/box. A product-page note now asks customers to confirm the unit before ordering. Do not infer a price basis from the product name or image.

Priority SKUs:
- P091, P092, P093: resistor boxes labelled 5000 pcs. P091 currently shows ৳1, so its price basis especially needs confirmation.
- P102: 1000-piece resistor assortment.
- P109: 100-piece capacitor assortment.
- P152: 2-piece joystick bundle.
- P157, P158, P159: 40-piece jumper-wire packs.
- P166: zip-tie pack.
- P171: full wire kit.
- P178: IR remote and receiver kit.
- P187 and P190: battery and charger bundles.
- P206: desoldering pump and wick listing.

No prices, quantities or product names were changed to avoid guessing.

## Visual assets

Product imagery continues to use the committed local product-image paths. Existing project photos are retained. No dedicated shop-interior photograph was identified in the committed assets during this pass, so no fabricated shop photo was added.

## Files changed in PR #29

- `docs/PROFESSIONAL_STOREFRONT_DESIGN_AUDIT.md` (earlier design audit)
- `docs/STOREFRONT_RETAIL_REFRESH.md`
- `package-lock.json` (dependency audit update)
- `src/app/layout.tsx` (theme initialization)
- `src/app/theme-overrides.css` (dark theme)
- `src/components/theme-toggle.tsx` (theme control)
- `src/app/page.tsx`
- `src/app/globals.css`
- `src/app/products/[slug]/page.tsx`
- `src/app/projects/page.tsx`
- `src/app/about/page.tsx`
- `src/components/site-header.tsx`
- `src/components/site-footer.tsx`
- `src/components/home-reviews.tsx`
- `src/components/home-project-showcase.tsx`
- `src/components/shop-catalogue.tsx`
- `src/components/cart/product-purchase-control.tsx`
- `src/components/cart/cart-page-client.tsx`
- `src/components/account/account-profile-client.tsx`
- `src/components/orders/order-confirmation-client.tsx`
- `src/config/business.ts`
- `src/data/storefront.ts`
- `src/lib/supabase/catalog-search.ts`
- `src/app/api/feedback/route.ts`
- `src/app/admin/(protected)/reviews/page.tsx`
- `src/app/admin/(protected)/payments/page.tsx`
- `src/app/admin/(protected)/orders/page.tsx`

## Verification status

- Public catalogue snapshot: 208 published products, 18 categories.
- Duplicate-name report: P121 identified and preserved.
- Unpriced product report: 49 products.
- Carousel duplicate row: existing `aria-hidden` and `inert` confirmed.
- No database schema, auth or checkout logic changes.
- Automated CI, typecheck, lint, tests, production build and staging visual/browser QA must pass before merge.