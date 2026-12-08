"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Category, Product } from "@/lib/catalog/types";
import { formatPriceBdt } from "@/lib/format";
import { ProductPhoto } from "@/components/product-photo";
import { ProductPurchaseControl } from "@/components/cart/product-purchase-control";

type Sort = "relevance" | "name-asc" | "price-asc" | "price-desc" | "newest";

const availabilityLabels: Record<string, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  availability_on_request: "Ask about availability",
  backorder: "Backorder",
  build_to_order: "Pre-order · next drop 7–14 days",
  discontinued: "Discontinued",
  unknown: "Availability to confirm",
};

export function ShopCatalogue({ categories, initialQuery, initialCategory, initialPage, initialProducts, initialTotalCount, initialConfigured, featuredProducts, discountedProducts }: {
  categories: readonly Category[];
  initialPage: number;
  initialQuery: string;
  initialCategory: string;
  initialProducts: Product[];
  initialTotalCount: number;
  initialConfigured: boolean;
  featuredProducts: Product[];
  discountedProducts: Product[];
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState<Sort>("relevance");
  const [page, setPage] = useState(initialPage);
  const hasInitialResults = initialQuery === "" && initialCategory === "" && initialProducts.length > 0;
  const skipInitialRequest = useRef(hasInitialResults);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [totalCount, setTotalCount] = useState(initialTotalCount);
  const [configured, setConfigured] = useState(initialConfigured);
  const [loading, setLoading] = useState(!hasInitialResults);
  const [failed, setFailed] = useState(false);
  const filters = useMemo(() => ({ query: query.trim(), category, minPrice, maxPrice, sort, page }), [query, category, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    if (skipInitialRequest.current) {
      skipInitialRequest.current = false;
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setFailed(false);
      const params = new URLSearchParams({ page: String(filters.page), sort: filters.sort });
      if (filters.query) params.set("query", filters.query);
      if (filters.category) params.set("category", filters.category);
      if (filters.minPrice !== "") params.set("min", filters.minPrice);
      if (filters.maxPrice !== "") params.set("max", filters.maxPrice);
      try {
        const response = await fetch(`/api/catalog/products?${params.toString()}`, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error("catalogue request failed");
        const payload = await response.json() as { products?: Product[]; totalCount?: number; configured?: boolean };
        setProducts(Array.isArray(payload.products) ? payload.products : []);
        if (typeof payload.totalCount === "number" && Number.isSafeInteger(payload.totalCount) && payload.totalCount >= 0) setTotalCount(payload.totalCount);
        setConfigured(payload.configured !== false);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        setFailed(true);
        setProducts([]);
        setTotalCount(0);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 160);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [filters]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (page > 1) url.searchParams.set("page", String(page));
    else url.searchParams.delete("page");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [page]);

  function resetPage(change: () => void) { change(); setPage(1); }
  function clearFilters() {
    setQuery(""); setCategory(""); setMinPrice(""); setMaxPrice(""); setSort("relevance"); setPage(1);
  }
  const priceInvalid = minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice);
  const totalPages = Math.max(1, Math.ceil(totalCount / 24));
  const pageNumbers = totalPages <= 12
    ? Array.from({ length: totalPages }, (_, index) => index + 1)
    : Array.from(new Set([1, ...(page > 2 ? [page - 1] : []), page, ...(page < totalPages - 1 ? [page + 1] : []), totalPages])).sort((a, b) => a - b);

  function renderPagination(position: "top" | "bottom") {
    if (loading || priceInvalid || failed || !configured || totalPages <= 1) return null;
    return (
      <nav className={`catalogue-pagination catalogue-pagination-${position}`} aria-label={"Catalogue pagination, page " + page}>
        <button className="button button-outline" type="button" disabled={page === 1}
          aria-label="Previous page" onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
        <div className="catalogue-page-numbers">
          {pageNumbers.map((pageNumber, index) => (
            <span className="catalogue-page-number-wrap" key={pageNumber}>
              {index > 0 && pageNumber - pageNumbers[index - 1] > 1 ? <span className="catalogue-page-ellipsis" aria-hidden="true">…</span> : null}
              <button type="button" className="catalogue-page-number" aria-label={`Page ${pageNumber}`}
                aria-current={pageNumber === page ? "page" : undefined}
                onClick={() => setPage(pageNumber)}>{pageNumber}</button>
            </span>
          ))}
        </div>
        <span className="catalogue-pagination-current" aria-live="polite">Page {page} of {totalPages}</span>
        <button className="button button-outline" type="button" disabled={page >= totalPages}
          aria-label="Next page" onClick={() => setPage((current) => current + 1)}>Next</button>
      </nav>
    );
  }


  return (
    <section className="container shop-page">
      <div className="breadcrumb"><Link href="/">Home</Link><span>/</span><span>Shop</span></div>
      <div className="page-heading-row"><div><span className="section-kicker">THE CATALOGUE</span><h1>Shop components</h1><p>Find components by name, category or price.</p></div><span className="result-count">{loading ? "LOADING" : `${totalCount} LISTINGS / PAGE ${page} OF ${totalPages}`}</span></div>
      <section className="shop-discovery" aria-label="Shop highlights">
        <div className="shop-discovery-copy"><span className="section-kicker">THE KUNDU COMPONENT STORE</span><h2>Electronics parts for<br/><em>lab work and robot builds.</em></h2><p>Browse practical electronics components, robotics parts and tools selected for student projects and hands-on builds.</p><div className="shop-trust-points"><span>✓ Pickup in Khulna</span><span>✓ Clear product pricing</span><span>✓ Stock status on each item</span></div></div>
        <div className="shop-discovery-side"><span className="shop-discovery-index">KHULNA / BANGLADESH</span><strong>Components for study, repair<br/>and your next build.</strong><Link href="/contact">Contact the shop <span aria-hidden="true">↗</span></Link></div>
      </section>
      <nav className="shop-category-shortcuts" aria-label="Browse categories"><span>Browse categories</span>{categories.slice(0,9).map((item)=><button type="button" key={item.id} onClick={()=>{setCategory(item.slug);setPage(1);}}>{item.name}</button>)}</nav>
      {discountedProducts.length > 0 && <section className="shop-deals" aria-label="Genuine discounted products"><div className="shop-deals-heading"><div><span className="section-kicker">LIMITED PRICE OFFERS</span><h2>Good finds. Better prices.</h2><p>We show a discount only when the previous price is higher than the current price.</p></div><span className="shop-deals-stamp">REAL<br/>SAVINGS</span></div><div className="shop-deals-grid">{discountedProducts.map((product)=>{const saving=product.compareAtPriceBdt! - product.priceBdt!;const percent=Math.round((saving/product.compareAtPriceBdt!)*100);return <Link href={`/products/${product.slug}`} className="shop-deal-card" key={product.id}><div className="shop-deal-image"><span>{percent}% OFF</span><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug}/></div><div className="shop-deal-copy"><strong>{product.name}</strong><div><b>{formatPriceBdt(product.priceBdt)}</b><del>{formatPriceBdt(product.compareAtPriceBdt ?? null)}</del></div><small>You save {formatPriceBdt(saving)}</small></div></Link>;})}</div></section>}
      <section className="shop-featured" aria-label="Featured in-stock components"><div className="shop-featured-heading"><div><span className="section-kicker">READY FOR YOUR NEXT BUILD</span><h2>Shop picks</h2></div><span>Selected from currently in-stock catalogue items</span></div><div className="shop-featured-grid">{featuredProducts.map((product)=><article className="shop-featured-card" key={product.id}><Link href={`/products/${product.slug}`}><div className="shop-featured-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug}/></div><span>{product.sku}</span><strong>{product.name}</strong></Link><b>{formatPriceBdt(product.priceBdt)}</b><span className="product-tile-availability product-tile-availability-in_stock">In stock</span><ProductPurchaseControl productId={product.id} basePriceBdt={product.priceBdt} orderable={true} enquiryOnly={product.priceBdt === null} variants={[]}/></article>)}</div></section>
      <div className="shop-layout">
        <aside className="filter-panel" aria-label="Product filters"><div className="filter-heading"><h2>Filters</h2><button type="button" onClick={clearFilters}>Clear all</button></div>
          <label className="filter-label" htmlFor="shop-search">Search</label><input id="shop-search" className="field" value={query} onChange={(event) => resetPage(() => setQuery(event.target.value))} placeholder="Name, SKU or keyword" />
          <label className="filter-label" htmlFor="category-filter">Category</label><select id="category-filter" className="field" value={category} onChange={(event) => resetPage(() => setCategory(event.target.value))}><option value="">All categories</option>{categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}</select>
          <div className="filter-label">Price range (BDT)</div><div className="price-inputs"><label><span>Min ৳</span><input className="field" type="number" min="0" inputMode="numeric" value={minPrice} onChange={(event) => resetPage(() => setMinPrice(event.target.value))} /></label><label><span>Max ৳</span><input className="field" type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(event) => resetPage(() => setMaxPrice(event.target.value))} /></label></div>
          <button className="price-preset" type="button" onClick={() => { setMinPrice("0"); setMaxPrice("200"); setPage(1); }}>Use ৳0–৳200 range</button>
          <p className="filter-hint">Price limits are inclusive. No price limit is applied until you enter one or choose a range.</p>
        </aside>
        <div className="shop-results"><p className="bulk-price-note">For bulk packs and boxes, please contact us to confirm whether the listed price is per piece or per pack before ordering.</p><div className="results-toolbar"><span>{loading ? "Loading products…" : `Showing ${products.length} of ${totalCount} products · Page ${page} of ${totalPages}`}</span><label>Sort by <select value={sort} onChange={(event) => resetPage(() => setSort(event.target.value as Sort))}><option value="relevance">Relevance</option><option value="name-asc">Name A–Z</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="newest">Newest</option></select></label></div>
          {renderPagination("top")}
          {priceInvalid ? <div className="empty-catalogue"><h2>Check your price range</h2><p>The minimum cannot be greater than the maximum.</p></div>
            : failed ? <div className="empty-catalogue"><h2>Catalogue temporarily unavailable</h2><p>Please try again. No cached or fabricated product data is being shown.</p><button className="button button-dark" onClick={() => setPage(1)} type="button">Retry</button></div>
            : !configured ? <div className="empty-catalogue"><h2>We’re updating the product listings.</h2><p>Contact us if you need help finding a component.</p></div>
            : loading ? <div className="empty-catalogue" aria-live="polite"><h2>Loading catalogue…</h2></div>
            : products.length === 0 ? <div className="empty-catalogue"><h2>{page > 1 ? "No more products on this page." : "No products match these filters."}</h2><p>{page > 1 ? "Return to the previous page." : "Try another search or contact us and we will help you find the part."}</p><button className="button button-dark" type="button" onClick={page > 1 ? () => setPage(page - 1) : clearFilters}>{page > 1 ? "Previous page" : "Clear filters"}</button></div>
            : <div className="product-grid">{products.map((product) => <article key={product.id} className="product-tile"><Link href={`/products/${product.slug}`} className="product-tile-link"><div className="product-tile-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /></div><span className="product-tile-sku">{product.sku}</span><strong>{product.name}</strong></Link><span className="product-tile-price">{formatPriceBdt(product.priceBdt)}</span><span className={`product-tile-availability product-tile-availability-${product.availability}`}>{product.orderable && product.availability === "out_of_stock" ? "Pre-order, next drop 7 to 14 days" : availabilityLabels[product.availability] ?? availabilityLabels.unknown}</span><ProductPurchaseControl productId={product.id} basePriceBdt={product.priceBdt} orderable={product.orderable === true || product.availability === "in_stock" || product.availability === "low_stock" || product.availability === "build_to_order"} enquiryOnly={product.priceBdt === null} preorder={product.availability === "build_to_order" || (product.orderable === true && product.availability === "out_of_stock")} variants={[]}/></article>)}</div>}
          {renderPagination("bottom")}
        </div>
      </div>
    </section>
  );
}
