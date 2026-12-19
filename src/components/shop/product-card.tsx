"use client";

import type { ReactNode } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { ProductPurchaseControl } from "@/components/cart/product-purchase-control";
import { useCart } from "@/components/cart/cart-provider";
import { useLanguage } from "@/components/ui/language-provider";
import { useToast } from "@/components/ui/toast";
import { useQuickView } from "@/components/shop/quick-view";
import { compareStore, toSavedProduct, useListStore, wishlistStore } from "@/lib/stores/list-store";
import { availabilityLabels, canOrderFromTile, isNewProduct, isPreorder, stockTone } from "@/lib/catalog/availability";
import { discountPercent, formatPriceLocalised } from "@/lib/format";
import { productHref } from "@/config/links";
import type { Product } from "@/lib/catalog/types";

export type CardProduct = Pick<Product, "id" | "slug" | "name" | "priceBdt" | "categorySlug" | "availability"> & Partial<Pick<Product, "sku" | "brand" | "compareAtPriceBdt" | "images" | "orderable" | "updatedAt">>;

interface Props {
  product: CardProduct;
  /** Overrides price and previous price (used by hand-picked homepage promotions). */
  promo?: { previousPriceBdt: number; discountedPriceBdt: number };
  /** full: quantity + button (catalogue). quick: single add button. none: view only. */
  purchase?: "full" | "quick" | "none";
  variant?: "tile" | "deal";
  priority?: boolean;
  footer?: ReactNode;
}

function HeartIcon({ filled }: { filled: boolean }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.3C1.6 7.9 3.6 5 6.7 5c1.9 0 3.4 1 5.3 3 1.9-2 3.4-3 5.3-3 3.100 0 5.100 2.900 3.900 6.200-1.700 4.700-9.200 9.300-9.200 9.300Z" /></svg>;
}
function CompareIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4v16M17 4v16M3 8l4-4 4 4M13 16l4 4 4-4" /></svg>;
}
function EyeIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>;
}

export function StockPill({ availability, orderable }: { availability: string; orderable?: boolean }) {
  const { t } = useLanguage();
  const tone = stockTone(availability);
  const preorder = isPreorder({ availability, orderable });
  const label = preorder ? t("product.preorder") : availability === "in_stock" ? t("product.instock") : availability === "low_stock" ? t("product.low") : availability === "out_of_stock" ? t("product.out") : (availabilityLabels[availability] ?? availabilityLabels.unknown);
  return <span className={`kc-stock kc-stock-${preorder ? "warn" : tone}`}><i aria-hidden="true" />{label}</span>;
}

export function ProductCard({ product, promo, purchase = "none", variant = "tile", priority = false, footer }: Props) {
  const { t, lang } = useLanguage();
  const { toast } = useToast();
  const { addItem } = useCart();
  const { open: openQuickView } = useQuickView();
  const wishlist = useListStore(wishlistStore);
  const compare = useListStore(compareStore);
  const saved = wishlist.some((item) => item.id === product.id);
  const comparing = compare.some((item) => item.id === product.id);

  const price = promo ? promo.discountedPriceBdt : product.priceBdt;
  const previous = promo ? promo.previousPriceBdt : (product.compareAtPriceBdt ?? null);
  const percent = price !== null && previous !== null ? discountPercent(previous, price) : 0;
  const onSale = percent > 0;
  const preorder = isPreorder(product);
  const badges: Array<{ key: string; label: string; tone: string }> = [];
  if (onSale) badges.push({ key: "sale", label: `-${percent}%`, tone: "sale" });
  if (product.availability === "low_stock") badges.push({ key: "low", label: t("product.low"), tone: "warn" });
  if (preorder) badges.push({ key: "pre", label: t("product.preorder"), tone: "info" });
  if (!onSale && isNewProduct(product.updatedAt)) badges.push({ key: "new", label: t("product.new"), tone: "new" });

  const snapshot = toSavedProduct({ ...product, priceBdt: price, compareAtPriceBdt: previous });
  const href = productHref(product.slug);
  const orderable = canOrderFromTile(product);

  function toggleWishlist() {
    const result = wishlistStore.toggle(snapshot);
    toast(result === "added" ? t("wishlist.added") : t("wishlist.removed"), { tone: "info", action: result === "added" ? { label: t("header.wishlist"), href: "/shop/wishlist" } : undefined });
  }
  function toggleCompare() {
    const result = compareStore.toggle(snapshot);
    if (result === "full") toast(t("compare.max"), { tone: "info" });
  }

  return (
    <article className={`kc-card kc-product kc-${variant}`} data-on-sale={onSale || undefined}>
      <div className="kc-media">
        <a className="kc-media-link" href={href} aria-label={product.name} tabIndex={-1}>
          <ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} sizes={priority ? "(max-width: 700px) 50vw, 280px" : undefined} />
        </a>
        {badges.length > 0 && <div className="kc-badges">{badges.slice(0, 2).map((badge) => <span key={badge.key} className={`kc-badge kc-badge-${badge.tone}`}>{badge.label}</span>)}</div>}
        <div className="kc-tools">
          <button type="button" className="kc-tool" aria-pressed={saved} aria-label={`${t("product.save")}: ${product.name}`} title={t("product.save")} onClick={toggleWishlist}><HeartIcon filled={saved} /></button>
          <button type="button" className="kc-tool" aria-pressed={comparing} aria-label={`${t("product.compare")}: ${product.name}`} title={t("product.compare")} onClick={toggleCompare}><CompareIcon /></button>
          <button type="button" className="kc-tool kc-tool-eye" aria-label={`${t("product.quick")}: ${product.name}`} title={t("product.quick")} onClick={() => openQuickView(snapshot, { orderable: product.orderable })}><EyeIcon /></button>
        </div>
      </div>
      <div className="kc-body">
        <span className="kc-meta">{product.sku || product.categorySlug.replaceAll("-", " ")}</span>
        <h3 className="kc-title"><a href={href}>{product.name}</a></h3>
        <div className="kc-price">
          <strong className="kc-price-now">{formatPriceLocalised(price, lang)}</strong>
          {onSale && previous !== null && <del className="kc-price-was">{formatPriceLocalised(previous, lang)}</del>}
        </div>
        {onSale && price !== null && previous !== null && <span className="kc-save">{t("deals.save")} {formatPriceLocalised(previous - price, lang)}</span>}
        <StockPill availability={product.availability} orderable={product.orderable} />
      </div>
      <div className="kc-actions">
        {purchase === "full" && <ProductPurchaseControl productId={product.id} basePriceBdt={price} orderable={orderable} enquiryOnly={product.priceBdt === null} preorder={preorder} variants={[]} />}
        {purchase === "quick" && (
          <button type="button" className="button button-primary kc-add" disabled={!orderable || price === null} onClick={() => {
            addItem(product.id, 1, null);
            toast(`${t("cart.added")}: ${product.name}`, { action: { label: t("cart.view"), href: "/shop/cart" } });
          }}>{orderable ? t("product.add") : t("product.out")}</button>
        )}
        {purchase === "none" && <a className="button button-outline kc-view" href={href}>{t("product.view")}</a>}
        {footer}
      </div>
    </article>
  );
}
