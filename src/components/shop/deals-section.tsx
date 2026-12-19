"use client";

import { useEffect, useState } from "react";
import { ProductCard, type CardProduct } from "@/components/shop/product-card";
import { ArrowRightIcon } from "@/components/icons";
import { useLanguage } from "@/components/ui/language-provider";
import { SHOP_PRODUCTS_URL } from "@/config/links";

export interface Deal { product: CardProduct; previousPriceBdt: number; discountedPriceBdt: number }

function useCountdown(endsAt: string | null) {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    const end = Date.parse(endsAt);
    if (!Number.isFinite(end)) return;
    const tick = () => setRemaining(Math.max(0, end - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);
  return remaining;
}

export function DealsSection({ deals, endsAt = null }: { deals: readonly Deal[]; endsAt?: string | null }) {
  const { t, num } = useLanguage();
  const remaining = useCountdown(endsAt);
  const pad = (n: number) => num(n).padStart(2, lang0(num));
  const total = remaining ?? 0;
  const parts = [
    { v: Math.floor(total / 86_400_000), l: "days" }, { v: Math.floor(total / 3_600_000) % 24, l: "hrs" },
    { v: Math.floor(total / 60_000) % 60, l: "min" }, { v: Math.floor(total / 1000) % 60, l: "sec" },
  ];
  return (
    <section className="container home-deals-section" aria-labelledby="deals-title">
      <div className="deals-shell">
        <div className="deals-head">
          <div>
            <span className="deals-kicker"><i aria-hidden="true" />{t("deals.kicker")}</span>
            <h2 id="deals-title">{t("deals.title")}</h2>
            <p>{t("deals.sub")}</p>
          </div>
          <div className="deals-head-side">
            {remaining !== null && remaining > 0 && (
              <div className="deals-countdown" role="timer" aria-label={`${t("deals.endsin")} ${parts.map((p) => `${p.v} ${p.l}`).join(" ")}`}>
                <span>{t("deals.endsin")}</span>
                <span className="deals-countdown-cells" aria-hidden="true">{parts.map((p) => <span className="deals-countdown-cell" key={p.l}><b>{pad(p.v)}</b><span>{p.l}</span></span>)}</span>
              </div>
            )}
            <a className="underlined-link" href={SHOP_PRODUCTS_URL}>{t("deals.shopall")} <ArrowRightIcon /></a>
          </div>
        </div>
        {deals.length > 0 ? (
          <div className="deals-grid">
            {deals.map((deal) => <ProductCard key={deal.product.id} product={deal.product} promo={{ previousPriceBdt: deal.previousPriceBdt, discountedPriceBdt: deal.discountedPriceBdt }} purchase="quick" variant="deal" />)}
          </div>
        ) : (
          <div className="empty-panel kc-card"><h2>No active discounts just yet.</h2><p>When a product is genuinely marked down, it appears here with its previous price and exact savings.</p><a className="button button-primary" href={SHOP_PRODUCTS_URL}>Browse the catalogue</a></div>
        )}
      </div>
    </section>
  );
}

function lang0(num: (n: number) => string): string {
  return num(0);
}
