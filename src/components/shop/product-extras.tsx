"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CopyIcon, HeartIcon, ShareIcon } from "@/components/icons";
import { CopyButton } from "@/components/ui/copy-button";
import { useLanguage } from "@/components/ui/language-provider";
import { useToast } from "@/components/ui/toast";
import { StockPill } from "@/components/shop/product-card";
import { compareStore, toSavedProduct, useListStore, wishlistStore } from "@/lib/stores/list-store";
import { formatPriceLocalised } from "@/lib/format";
import type { CardProduct } from "@/components/shop/product-card";

/** Hover to zoom on desktop, click for a full-size view. */
export function ImageZoom({ children, label }: { children: ReactNode; label: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [zooming, setZooming] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const { t } = useLanguage();
  function move(event: React.MouseEvent) {
    const rect = frame.current?.getBoundingClientRect();
    if (!rect || !frame.current) return;
    frame.current.style.setProperty("--zoom-x", `${((event.clientX - rect.left) / rect.width) * 100}%`);
    frame.current.style.setProperty("--zoom-y", `${((event.clientY - rect.top) / rect.height) * 100}%`);
  }
  function open() {
    const img = frame.current?.querySelector("img");
    if (!img) return;
    setSrc(img.currentSrc || img.src);
    window.setTimeout(() => dialog.current?.showModal(), 0);
  }
  return (
    <>
      <div ref={frame} className={`zoom-frame ${zooming ? "is-zooming" : ""}`} onMouseEnter={() => setZooming(true)} onMouseLeave={() => setZooming(false)} onMouseMove={move} onClick={open} role="group" aria-label={label}>
        {children}
        <span className="zoom-hint" aria-hidden="true">Zoom</span>
      </div>
      <dialog ref={dialog} className="kc-dialog zoom-lightbox" aria-label={label} onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}>
        <div className="kc-dialog-inner">
          <button type="button" className="kc-dialog-close" aria-label={t("common.close")} onClick={() => dialog.current?.close()}>×</button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src && <img src={src} alt={label} />}
        </div>
      </dialog>
    </>
  );
}

export function ProductActions({ product }: { product: CardProduct }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const wishlist = useListStore(wishlistStore);
  const compare = useListStore(compareStore);
  const saved = wishlist.some((item) => item.id === product.id);
  const comparing = compare.some((item) => item.id === product.id);
  const snapshot = toSavedProduct(product);
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) { await navigator.share({ title: product.name, url }); return; }
      await navigator.clipboard.writeText(url);
      toast(`${t("product.copied")}: link`, { tone: "info" });
    } catch { /* share dismissed */ }
  }
  return (
    <div className="product-actions-row">
      <button type="button" className="icon-text-btn" aria-pressed={saved} onClick={() => { const r = wishlistStore.toggle(snapshot); toast(r === "added" ? t("wishlist.added") : t("wishlist.removed"), { tone: "info" }); }}><HeartIcon filled={saved} />{t("product.save")}</button>
      <button type="button" className="icon-text-btn" aria-pressed={comparing} onClick={() => { if (compareStore.toggle(snapshot) === "full") toast(t("compare.max"), { tone: "info" }); }}>{t("product.compare")}</button>
      <button type="button" className="icon-text-btn" onClick={share}><ShareIcon />{t("product.share")}</button>
      {product.sku ? <span className="icon-text-btn">SKU {product.sku}<CopyButton value={product.sku} label="Copy SKU"><CopyIcon /></CopyButton></span> : null}
    </div>
  );
}

/** Desktop-only buy bar that appears after scrolling past the main purchase controls. */
export function StickyBuyBar({ product, anchorId }: { product: CardProduct; anchorId: string }) {
  const { lang } = useLanguage();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = document.getElementById(anchorId);
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0), { threshold: 0 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [anchorId]);
  return (
    <div className={`sticky-buy ${visible ? "is-visible" : ""}`} aria-hidden={!visible}>
      <strong>{product.name}</strong>
      <span className="kc-price-now">{formatPriceLocalised(product.priceBdt, lang)}</span>
      <StockPill availability={product.availability} orderable={product.orderable} />
      <button type="button" className="button button-primary" tabIndex={visible ? 0 : -1} onClick={() => document.getElementById(anchorId)?.scrollIntoView({ behavior: "smooth", block: "center" })}>{lang === "bn" ? "কিনুন" : "Buy options"}</button>
    </div>
  );
}
