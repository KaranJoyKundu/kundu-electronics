"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { ProductPurchaseControl } from "@/components/cart/product-purchase-control";
import { StockPill } from "@/components/shop/product-card";
import { useLanguage } from "@/components/ui/language-provider";
import { business } from "@/config/business";
import { productHref } from "@/config/links";
import { canOrderFromTile, isPreorder } from "@/lib/catalog/availability";
import { discountPercent, formatPriceLocalised } from "@/lib/format";
import type { SavedProduct } from "@/lib/stores/list-store";

interface QuickViewContextValue { open: (product: SavedProduct, extra?: { orderable?: boolean }) => void }
const QuickViewContext = createContext<QuickViewContextValue>({ open: () => undefined });

export function useQuickView() {
  return useContext(QuickViewContext);
}

export function QuickViewProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ product: SavedProduct; orderable?: boolean } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const { t, lang } = useLanguage();

  const open = useCallback<QuickViewContextValue["open"]>((product, extra) => {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setState({ product, orderable: extra?.orderable });
  }, []);
  const value = useMemo(() => ({ open }), [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (state && !dialog.open) dialog.showModal();
    if (!state && dialog.open) dialog.close();
  }, [state]);

  function close() {
    setState(null);
    window.setTimeout(() => returnFocus.current?.focus(), 0);
  }

  const product = state?.product;
  const price = product?.priceBdt ?? null;
  const previous = product?.compareAtPriceBdt ?? null;
  const percent = price !== null && previous !== null ? discountPercent(previous, price) : 0;
  const whatsapp = product ? `${business.contact.whatsappUrl}?text=${encodeURIComponent(`Hello Kundu Electronics, I am interested in ${product.name} (${product.sku || product.id}). Could you confirm current availability?`)}` : "#";

  return (
    <QuickViewContext.Provider value={value}>
      {children}
      <dialog ref={dialogRef} className="kc-dialog kc-quickview" aria-label={product ? product.name : "Quick view"} onClose={() => setState(null)} onClick={(event) => { if (event.target === dialogRef.current) close(); }}>
        {product && (
          <div className="kc-dialog-inner">
            <button type="button" className="kc-dialog-close" aria-label={t("common.close")} onClick={close}>×</button>
            <div className="kc-quickview-media">
              <ProductPhoto name={product.name} sku={product.sku} category={product.category} imageSrc={product.image} sizes="(max-width: 760px) 90vw, 420px" />
              {percent > 0 && <span className="kc-badge kc-badge-sale kc-quickview-badge">-{percent}%</span>}
            </div>
            <div className="kc-quickview-info">
              <span className="kc-meta">{product.sku || product.category.replaceAll("-", " ")}</span>
              <h2>{product.name}</h2>
              <div className="kc-price">
                <strong className="kc-price-now">{formatPriceLocalised(price, lang)}</strong>
                {percent > 0 && previous !== null && <del className="kc-price-was">{formatPriceLocalised(previous, lang)}</del>}
              </div>
              <StockPill availability={product.availability} orderable={state?.orderable} />
              <ProductPurchaseControl productId={product.id} basePriceBdt={price} orderable={canOrderFromTile({ availability: product.availability, orderable: state?.orderable })} enquiryOnly={price === null} preorder={isPreorder({ availability: product.availability, orderable: state?.orderable })} variants={[]} />
              <div className="kc-quickview-links">
                <a className="button button-outline" href={whatsapp} target="_blank" rel="noopener noreferrer">{t("product.askwa")} ↗</a>
                <a className="text-link" href={productHref(product.slug)}>{t("product.view")} →</a>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </QuickViewContext.Provider>
  );
}
