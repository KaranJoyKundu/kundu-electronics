"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Category, Product } from "@/lib/catalog/types";
import { business } from "@/config/business";
import { ProductCard } from "@/components/shop/product-card";
import { Breadcrumbs } from "@/components/shop/breadcrumbs";
import { GridIcon, ListIcon } from "@/components/icons";
import { homepagePromotions } from "@/config/promotions";

type Sort = "relevance" | "name-asc" | "price-asc" | "price-desc" | "newest";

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
  const [view, setView] = useState<"grid" | "list">("grid");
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
        const response = await fetch(`/shop/api/catalog/products?${params.toString()}`, { signal: controller.signal, cache: "no-store" });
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
      <Breadcrumbs items={[{ label: "Home", href: "/shop" }, { label: "Shop" }]} />
      <div className="page-heading-row"><div><span className="section-kicker">THE CATALOGUE</span><h1>Shop components</h1><p>Find components by name, category or price.</p></div><span className="result-count">{loading ? "LOADING" : `${totalCount} LISTINGS / PAGE ${page} OF ${totalPages}`}</span></div>
      <section className="shop-discovery" aria-label="Shop highlights">
        <div className="shop-discovery-copy"><span className="section-kicker">THE KUNDU COMPONENT STORE</span><h2>Electronics parts for<br/><em>lab work and robot builds.</em></h2><p>Browse practical electronics components, robotics parts and tools selected for student projects and hands-on builds.</p><div className="shop-trust-points"><span>✓ Pickup in Khulna</span><span>✓ Clear product pricing</span><span>✓ Stock status on each item</span></div></div>
        <div className="shop-discovery-side"><span className="shop-discovery-index">KHULNA / BANGLADESH</span><strong>Components for study, repair<br/>and your next build.</strong><Link href="/shop/contact">Contact the shop <span aria-hidden="true">↗</span></Link></div>
      </section>
      <nav className="shop-category-shortcuts" aria-label="Browse categories"><span>Browse categories</span><button type="button" className={category === "" ? "is-active" : ""} aria-pressed={category === ""} onClick={()=>{setCategory("");setPage(1);}}>All</button>{categories.slice(0,12).map((item)=><button type="button" key={item.id} className={category === item.slug ? "is-active" : ""} aria-pressed={category === item.slug} onClick={()=>{setCategory(item.slug);setPage(1);}}>{item.name}</button>)}</nav>
      {discountedProducts.length > 0 && <section className="shop-deals" aria-label="Genuine discounted products"><div className="shop-deals-heading"><div><span className="deals-kicker"><i aria-hidden="true" />Limited price offers</span><h2>Good finds. Better prices.</h2><p>We show a discount only when the previous price is higher than the current price.</p></div></div><div className="deals-grid">{discountedProducts.map((product) => <ProductCard key={product.id} product={product} purchase="quick" variant="deal" />)}</div></section>}
      <div className="shop-layout">
        <aside className="filter-panel" aria-label="Product filters"><div className="filter-heading"><h2>Filters</h2><button type="button" onClick={clearFilters}>Clear all</button></div>
          <label className="filter-label" htmlFor="shop-search">Search</label><input id="shop-search" className="field" value={query} onChange={(event) => resetPage(() => setQuery(event.target.value))} placeholder="Name, SKU or keyword" />
          <label className="filter-label" htmlFor="category-filter">Category</label><select id="category-filter" className="field" value={category} onChange={(event) => resetPage(() => setCategory(event.target.value))}><option value="">All categories</option>{categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}</select>
          <div className="filter-label">Price range (BDT)</div><div className="price-inputs"><label><span>Min ৳</span><input className="field" type="number" min="0" inputMode="numeric" value={minPrice} onChange={(event) => resetPage(() => setMinPrice(event.target.value))} /></label><label><span>Max ৳</span><input className="field" type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(event) => resetPage(() => setMaxPrice(event.target.value))} /></label></div>
          <button className="price-preset" type="button" onClick={() => { setMinPrice("0"); setMaxPrice("200"); setPage(1); }}>Use ৳0–৳200 range</button>
          <p className="filter-hint">Price limits are inclusive. No price limit is applied until you enter one or choose a range.</p>
        </aside>
        <div className="shop-results"><p className="bulk-price-note">For bulk packs and boxes, please contact us to confirm whether the listed price is per piece or per pack before ordering.</p>{(query.trim() || category || minPrice !== "" || maxPrice !== "") && <div className="active-filters" aria-label="Active filters">{query.trim() && <span className="filter-chip">Search: {query.trim()}<button type="button" aria-label="Remove search filter" onClick={() => resetPage(() => setQuery(""))}>×</button></span>}{category && <span className="filter-chip">{categories.find((item) => item.slug === category)?.name ?? category}<button type="button" aria-label="Remove category filter" onClick={() => resetPage(() => setCategory(""))}>×</button></span>}{(minPrice !== "" || maxPrice !== "") && <span className="filter-chip">৳{minPrice || 0} to {maxPrice ? "৳" + maxPrice : "any"}<button type="button" aria-label="Remove price filter" onClick={() => { setMinPrice(""); setMaxPrice(""); setPage(1); }}>×</button></span>}</div>}<div className="results-toolbar"><span>{loading ? "Loading products…" : `Showing ${products.length} of ${totalCount} products · Page ${page} of ${totalPages}`}</span><div className="view-toggle" role="group" aria-label="Layout"><button type="button" aria-pressed={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")}><GridIcon /></button><button type="button" aria-pressed={view === "list"} aria-label="List view" onClick={() => setView("list")}><ListIcon /></button></div><label>Sort by <select value={sort} onChange={(event) => resetPage(() => setSort(event.target.value as Sort))}><option value="relevance">Relevance</option><option value="name-asc">Name A–Z</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="newest">Newest</option></select></label></div>
          {renderPagination("top")}
          {priceInvalid ? <div className="empty-catalogue"><h2>Check your price range</h2><p>The minimum cannot be greater than the maximum.</p></div>
            : failed ? <div className="empty-catalogue"><h2>Catalogue temporarily unavailable</h2><p>Please try again. No cached or fabricated product data is being shown.</p><button className="button button-dark" onClick={() => setPage(1)} type="button">Retry</button></div>
            : !configured ? <div className="empty-catalogue"><h2>We’re updating the product listings.</h2><p>Contact us if you need help finding a component.</p></div>
            : loading ? <div className="skeleton-grid in-catalogue" role="status" aria-label="Loading catalogue">{Array.from({ length: 6 }, (_, index) => <div className="skeleton-card" key={index}><div className="skeleton skeleton-media" /><div className="skeleton skeleton-line" /><div className="skeleton skeleton-line skeleton-short" /></div>)}</div>
            : products.length === 0 ? <div className="empty-catalogue"><h2>{page > 1 ? "No more products on this page." : "No products match these filters."}</h2><p>{page > 1 ? "Return to the previous page." : "Try another search or contact us and we will help you find the part."}</p><div className="empty-catalogue-actions"><button className="button button-dark" type="button" onClick={page > 1 ? () => setPage(page - 1) : clearFilters}>{page > 1 ? "Previous page" : "Clear filters"}</button><Link className="button button-outline" href={business.contact.whatsappUrl + "?text=" + encodeURIComponent("Hello Kundu Electronics, I couldn't find this component: " + query.trim() + ". Can you help me find it?")} target="_blank" rel="noopener noreferrer">Ask on WhatsApp ↗</Link></div></div>
            : <div className={`product-grid ${view === "list" ? "is-list" : ""}`}>{products.map((product) => <ProductCard key={product.id} product={product} promo={homepagePromotions[product.sku ?? ""]} purchase="full" />)}</div>}
          {renderPagination("bottom")}
        </div>
      </div>
    </section>
  );
}
