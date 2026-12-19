"use client";

import { useEffect } from "react";
import { ProductCard } from "@/components/shop/product-card";
import { useLanguage } from "@/components/ui/language-provider";
import { recentStore, toSavedProduct, useListStore, wishlistStore, type SavedProduct } from "@/lib/stores/list-store";
import type { CardProduct } from "@/components/shop/product-card";
import type { Product } from "@/lib/catalog/types";

function asCard(item: SavedProduct): CardProduct {
  return { id: item.id, slug: item.slug, name: item.name, sku: item.sku, priceBdt: item.priceBdt, compareAtPriceBdt: item.compareAtPriceBdt, categorySlug: item.category, availability: item.availability as Product["availability"], images: item.image ? [{ src: item.image, alt: item.name }] : [], brand: item.brand ?? undefined };
}

/** Records the product being viewed. Renders nothing. */
export function RecentTracker({ product }: { product: CardProduct }) {
  useEffect(() => {
    recentStore.add(toSavedProduct(product));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);
  return null;
}

export function RecentlyViewed({ excludeId, limit = 4 }: { excludeId?: string; limit?: number }) {
  const { t } = useLanguage();
  const items = useListStore(recentStore).filter((item) => item.id !== excludeId).slice(0, limit);
  if (items.length === 0) return null;
  return (
    <section className="container strip-section" aria-labelledby="recent-title">
      <div className="section-head"><h2 id="recent-title">{t("product.recent")}</h2><button type="button" className="text-link" onClick={() => recentStore.clear()}>{t("compare.clear")}</button></div>
      <div className="strip-grid">{items.map((item) => <ProductCard key={item.id} product={asCard(item)} purchase="none" />)}</div>
    </section>
  );
}

export function WishlistGrid() {
  const { t } = useLanguage();
  const items = useListStore(wishlistStore);
  if (items.length === 0) {
    return <div className="empty-panel kc-card"><h2>{t("wishlist.empty")}</h2><p>Tap the heart on any product to save it here for later. Your list stays on this device.</p><a className="button button-primary" href="/shop">Browse the shop</a></div>;
  }
  return (
    <>
      <div className="section-head"><span>{items.length} saved</span><button type="button" className="text-link" onClick={() => wishlistStore.clear()}>{t("compare.clear")}</button></div>
      <div className="strip-grid">{items.map((item) => <ProductCard key={item.id} product={asCard(item)} purchase="quick" />)}</div>
    </>
  );
}
