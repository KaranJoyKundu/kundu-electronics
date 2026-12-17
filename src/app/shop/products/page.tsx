import type { Metadata } from "next";
import { getStorefrontCatalogue } from "@/data/storefront";
import { ShopCatalogue } from "@/components/shop-catalogue";

export const metadata: Metadata = { title: "Shop electronics components" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const initialQuery = typeof params.query === "string" ? params.query : "";
  const initialCategory = typeof params.category === "string" ? params.category : "";
  const requestedPage = typeof params.page === "string" ? Number(params.page) : 1;
  const initialPage = Number.isSafeInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 400 ? requestedPage : 1;
  const hasInitialFilters = Boolean(initialQuery || initialCategory);
  const catalogue = await getStorefrontCatalogue(211, 1);
  const canUseServerProducts = !hasInitialFilters;
  return (
    <ShopCatalogue
      categories={catalogue.categories}
      initialQuery={initialQuery}
      initialCategory={initialCategory}
      initialPage={initialPage}
      featuredProducts={catalogue.products.filter((product) => product.availability === "in_stock").slice(0, 4)}
      discountedProducts={catalogue.products.filter((product) => typeof product.priceBdt === "number" && typeof product.compareAtPriceBdt === "number" && product.compareAtPriceBdt > product.priceBdt).slice(0, 4)}
      initialProducts={canUseServerProducts ? catalogue.products.slice((initialPage - 1) * 24, initialPage * 24) : []}
      initialTotalCount={canUseServerProducts ? catalogue.totalCount : 0}
      initialConfigured={catalogue.connected}
    />
  );
}
