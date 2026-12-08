import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { parseHmacSecret } from "@/lib/checkout/security";
import { getLocalProductImagePath } from "@/lib/product-image-paths";
import type { Category, Product, ProductAvailability, ProductVariant } from "@/lib/catalog/types";
import { getPublishedCategories, getPublishedProducts } from "@/data/catalogue";
import { parsePublicPaymentMethods, type ConfiguredPaymentMethod } from "@/lib/checkout/payment-methods";
import { parseCatalogSearchRows } from "@/lib/supabase/catalog-search";

const availabilityValues = new Set<ProductAvailability>([
  "unknown", "in_stock", "low_stock", "out_of_stock", "availability_on_request",
  "backorder", "discontinued", "build_to_order",
]);

function cleanProductText(value: string | null | undefined): string | undefined {
  return typeof value === "string" ? value.replaceAll("—", ",").replace(/\s+/g, " ").trim() : undefined;
}

function localProductImages(sku: string | null | undefined, name: string) {
  const src = getLocalProductImagePath(sku);
  return src ? [{ src, alt: name }] : [];
}

function safeAvailability(value: unknown): ProductAvailability {
  return typeof value === "string" && availabilityValues.has(value as ProductAvailability)
    ? value as ProductAvailability
    : "unknown";
}



export async function getStorefrontCatalogue(productLimit = 8, page = 1): Promise<{ products: Product[]; categories: Category[]; connected: boolean; totalCount: number }> {
  const safeProductLimit = Number.isInteger(productLimit) ? Math.min(250, Math.max(1, productLimit)) : 8;
  const safePage = Number.isSafeInteger(page) ? Math.min(400, Math.max(1, page)) : 1;
  const offset = (safePage - 1) * safeProductLimit;
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    const fallback = getPublishedProducts();
    return { products: fallback.slice(offset, offset + safeProductLimit), categories: getPublishedCategories(), connected: false, totalCount: fallback.length };
  }

  const [{ data, error }, { data: countData, error: countError }] = await Promise.all([
    supabase.rpc("get_public_catalogue_products", { p_limit: safeProductLimit, p_offset: offset }),
    supabase.rpc("count_catalog_products", { p_query: "", p_category_slug: null, p_min_price_bdt: null, p_max_price_bdt: null }),
  ]);
  if (error || countError || !Array.isArray(data)) return { products: [], categories: [], connected: true, totalCount: 0 };

  const categoryMap = new Map<string, Category>();
  const products: Product[] = data.flatMap((row) => {
    if (typeof row.id !== "string" || typeof row.slug !== "string" || typeof row.name !== "string"
      || typeof row.category_id !== "string" || typeof row.category_slug !== "string" || typeof row.category_name !== "string") return [];
    const price = row.price_bdt === null ? null : Number(row.price_bdt);
    const compareAt = row.compare_at_price_bdt === null ? null : Number(row.compare_at_price_bdt);
    if ((price !== null && (!Number.isSafeInteger(price) || price <= 0))
      || (compareAt !== null && (!Number.isSafeInteger(compareAt) || compareAt <= 0))) return [];
    if (!categoryMap.has(row.category_id)) categoryMap.set(row.category_id, {
      id: row.category_id, slug: row.category_slug, name: row.category_name, published: true, sortOrder: Number(row.sort_order) || 0,
    });
    return [{
      id: row.id, sku: row.sku ?? "", slug: row.slug, name: cleanProductText(row.name) ?? row.name,
      brand: row.brand ?? undefined, summary: cleanProductText(row.short_description),
      description: cleanProductText(row.description), priceBdt: price,
      compareAtPriceBdt: compareAt, categorySlug: row.category_slug,
      availability: safeAvailability(row.public_availability), images: localProductImages(row.sku, row.name),
      published: true, orderable: row.orderable === true, updatedAt: row.published_at ?? "",
    }];
  });

  const totalCount = Number(countData);
  if (!Number.isSafeInteger(totalCount) || totalCount < 0) return { products: [], categories: [], connected: true, totalCount: 0 };
  return { products, categories: [...categoryMap.values()], connected: true, totalCount };
}

/** Fetch a small, explicit SKU set without depending on the general catalogue page window. */

/** Homepage Shop Picks use the same published-catalogue RPC as the working shop API. */
export async function getStorefrontShopPicks(limit = 30): Promise<Product[]> {
  const safeLimit = Number.isInteger(limit) ? Math.min(100, Math.max(1, limit)) : 30;
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getPublishedProducts().filter((product) => product.availability === "in_stock");
  const { data, error } = await supabase.rpc("search_catalog_products", {
    p_query: "", p_category_slug: null, p_min_price_bdt: null, p_max_price_bdt: null,
    p_sort: "name_asc", p_limit: safeLimit, p_offset: 0,
  });
  if (error) return [];
  return parseCatalogSearchRows(data).map((row) => ({
    id: row.id, sku: row.sku ?? "", slug: row.slug, name: cleanProductText(row.name) ?? row.name,
    brand: row.brand ?? undefined, summary: cleanProductText(row.short_description),
    priceBdt: row.price_bdt, categorySlug: row.category_slug,
    availability: safeAvailability(row.public_availability),
    images: localProductImages(row.sku, row.name), published: true, updatedAt: "",
  }));
}

export async function getStorefrontProductsBySkus(skus: readonly string[]): Promise<Product[]> {
  const wanted = [...new Set(skus.map((sku) => sku.trim()).filter(Boolean))];
  if (wanted.length === 0) return [];
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getPublishedProducts().filter((product) => wanted.includes(product.sku ?? ""));
  // Use the same narrowly scoped public RPC as the working catalogue. The old
  // direct catalog_products view query could return no rows under the view's
  // grants/RLS configuration even though the products were publicly published.
  const { data, error } = await supabase.rpc("get_public_catalogue_products", { p_limit: 250, p_offset: 0 });
  if (error || !Array.isArray(data)) return [];
  const wantedSet = new Set(wanted);
  return data.flatMap((row) => {
    if (typeof row.sku !== "string" || !wantedSet.has(row.sku) || typeof row.id !== "string"
      || typeof row.slug !== "string" || typeof row.name !== "string" || typeof row.category_slug !== "string") return [];
    const priceBdt = row.price_bdt === null ? null : Number(row.price_bdt);
    const compareAtPriceBdt = row.compare_at_price_bdt === null ? null : Number(row.compare_at_price_bdt);
    if ((priceBdt !== null && (!Number.isSafeInteger(priceBdt) || priceBdt <= 0))
      || (compareAtPriceBdt !== null && (!Number.isSafeInteger(compareAtPriceBdt) || compareAtPriceBdt <= 0))) return [];
    return [{ id: row.id, sku: row.sku, slug: row.slug, name: cleanProductText(row.name) ?? row.name, brand: row.brand ?? undefined,
      summary: cleanProductText(row.short_description), description: cleanProductText(row.description), priceBdt, compareAtPriceBdt,
      categorySlug: row.category_slug, availability: safeAvailability(row.public_availability),
      images: localProductImages(row.sku, row.name), published: true, orderable: row.orderable === true, updatedAt: row.published_at ?? "" }];
  }).sort((a, b) => wanted.indexOf(a.sku ?? "") - wanted.indexOf(b.sku ?? ""));
}
export async function getStorefrontCategories(): Promise<Category[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getPublishedCategories();
  const { data, error } = await supabase.from("catalog_categories")
    .select("id,parent_id,slug,name,description,sort_order").order("sort_order").order("name");
  if (error) return [];
  const rows = data ?? [];
  const categoryById = new Map(rows.map((row) => [row.id, row]));
  return rows.map((row) => ({
    id: row.id, slug: row.slug, name: cleanProductText(row.name) ?? row.name, description: cleanProductText(row.description),
    parentSlug: row.parent_id ? categoryById.get(row.parent_id)?.slug : undefined,
    published: true, sortOrder: row.sort_order,
  }));
}

export async function getStorefrontProduct(slug: string): Promise<Product | null> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return getPublishedProducts().find((product) => product.slug === slug) ?? null;
  const { data, error } = await supabase.rpc("get_public_product_by_slug", { p_slug: slug });
  if (error || !Array.isArray(data) || data.length !== 1) return null;
  const row = data[0];
  const priceBdt = row.price_bdt === null ? null : Number(row.price_bdt);
  const compareAtPriceBdt = row.compare_at_price_bdt === null ? null : Number(row.compare_at_price_bdt);
  if (priceBdt !== null && (!Number.isSafeInteger(priceBdt) || priceBdt <= 0)) return null;
  if (compareAtPriceBdt !== null && (!Number.isSafeInteger(compareAtPriceBdt) || compareAtPriceBdt <= 0)) return null;
  return {
    id: row.id, sku: row.sku ?? "", slug: row.slug, name: cleanProductText(row.name) ?? row.name, brand: row.brand ?? undefined,
    summary: cleanProductText(row.short_description), description: cleanProductText(row.description),
    priceBdt, compareAtPriceBdt, categorySlug: row.category_slug,
    availability: safeAvailability(row.public_availability),
    images: localProductImages(row.sku, row.name),
    published: true, orderable: row.orderable === true, updatedAt: row.published_at ?? "",
  };
}

export async function getStorefrontProductDetails(productId: string) {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { variants: [], specifications: [], availableQuantity: null as number | null };

  const [variantResult, specificationResult, inventoryResult] = await Promise.all([
    supabase.from("catalog_product_variants")
      .select("id,product_id,sku,name,option_values,price_override_bdt,sort_order")
      .eq("product_id", productId).order("sort_order"),
    supabase.from("catalog_product_specifications")
      .select("id,product_id,label,value,unit,sort_order")
      .eq("product_id", productId).order("sort_order"),
    supabase.rpc("get_public_inventory_quantity", { p_product_id: productId }),
  ]);

  const variants: ProductVariant[] = variantResult.error ? [] : (variantResult.data ?? []).flatMap((row) => {
    const optionValues = row.option_values && typeof row.option_values === "object" && !Array.isArray(row.option_values)
      ? Object.fromEntries(Object.entries(row.option_values as Record<string, unknown>).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
      : {};
    const override = row.price_override_bdt === null ? null : Number(row.price_override_bdt);
    if (override !== null && (!Number.isSafeInteger(override) || override <= 0)) return [];
    return [{ id: row.id, sku: row.sku ?? null, name: cleanProductText(row.name) ?? row.name, optionValues, priceOverrideBdt: override }];
  });

  return {
    variants,
    specifications: specificationResult.error ? [] : specificationResult.data ?? [],
    availableQuantity: inventoryResult.error || inventoryResult.data === null ? null : Number(inventoryResult.data),
  };
}

export interface PublicCheckoutConfig {
  checkoutEnabled: boolean;
  deliveryZones: Array<{ id: string; code: string; name: string; description: string | null; deliveryChargeBdt: number }>;
  paymentMethods: ConfiguredPaymentMethod[];
}

export async function getPublicCheckoutConfig(): Promise<PublicCheckoutConfig> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { checkoutEnabled: false, deliveryZones: [], paymentMethods: [] };
  const { data, error } = await supabase.rpc("get_public_checkout_config");
  if (error || !data || typeof data !== "object") {
    return { checkoutEnabled: false, deliveryZones: [], paymentMethods: [] };
  }
  const config = data as Record<string, unknown>;
  const deliveryZones = Array.isArray(config.deliveryZones) ? config.deliveryZones.flatMap((zone) => {
    if (!zone || typeof zone !== "object") return [];
    const row = zone as Record<string, unknown>;
    const charge = Number(row.deliveryChargeBdt);
    if (typeof row.id !== "string" || typeof row.code !== "string" || typeof row.name !== "string" || !Number.isSafeInteger(charge) || charge < 0) return [];
    return [{ id: row.id, code: row.code, name: cleanProductText(row.name) ?? row.name, description: typeof row.description === "string" ? row.description : null, deliveryChargeBdt: charge }];
  }) : [];
  const paymentMethods = parsePublicPaymentMethods(config.paymentMethods);
  const serverCheckoutReady = Boolean(parseHmacSecret(process.env.APP_HMAC_SECRET) && createAdminSupabaseClient());
  return {
    checkoutEnabled: config.checkoutEnabled === true && serverCheckoutReady,
    deliveryZones,
    paymentMethods,
  };
}
