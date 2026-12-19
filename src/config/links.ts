/**
 * Single source of truth for cross-site links.
 *
 * Until the storefront and kundu.tech are merged, every product or shop link
 * must point at the production shop. Change SHOP_PRODUCTS_URL (or flip
 * PRODUCT_DETAIL_LINKS to "slug") here and every link in the site follows.
 */
export const SITE_ORIGIN = "https://www.kundu.tech";

/** The one URL that every "shop" or "product" link points to. */
export const SHOP_PRODUCTS_URL = `${SITE_ORIGIN}/shop/products`;

/**
 * "listing": every product card links to SHOP_PRODUCTS_URL (current requirement).
 * "slug":    product cards link to SHOP_PRODUCTS_URL/<slug> (use after the sites merge).
 */
export const PRODUCT_DETAIL_LINKS: "listing" | "slug" = "listing";

export function productHref(slug: string): string {
  return PRODUCT_DETAIL_LINKS === "slug" ? `${SHOP_PRODUCTS_URL}/${encodeURIComponent(slug)}` : SHOP_PRODUCTS_URL;
}

export function productsSearchHref(query: string): string {
  const trimmed = query.trim();
  return trimmed ? `${SHOP_PRODUCTS_URL}?query=${encodeURIComponent(trimmed)}` : SHOP_PRODUCTS_URL;
}

export function productsCategoryHref(categorySlug: string): string {
  return categorySlug ? `${SHOP_PRODUCTS_URL}?category=${encodeURIComponent(categorySlug)}` : SHOP_PRODUCTS_URL;
}
