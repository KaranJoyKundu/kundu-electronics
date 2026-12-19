import { randomInt } from "node:crypto";
import Link from "next/link";
import { HomeProjectShowcase } from "@/components/home-project-showcase";
import { HomeProductCarousel } from "@/components/home-product-carousel";
import { ArrowRightIcon } from "@/components/icons";
import { getStorefrontCatalogue, getStorefrontShopPicks } from "@/data/storefront";
import { HomeReviews } from "@/components/home-reviews";
import { HomeContactSection } from "@/components/home-contact-section";
import { ProductCard } from "@/components/shop/product-card";
import { DealsSection } from "@/components/shop/deals-section";
import { LocationCard } from "@/components/shop/location-card";
import { RecentlyViewed } from "@/components/shop/recently-viewed";
import { FaqList } from "@/components/shop/faq-list";
import { Reveal } from "@/components/ui/reveal";
import { CountUp } from "@/components/ui/count-up";
import { T } from "@/components/ui/language-provider";
import { features } from "@/config/features";
import { homepagePromotions } from "@/config/promotions";
import { SHOP_PRODUCTS_URL } from "@/config/links";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [catalogueProducts, fullCatalogue] = await Promise.all([getStorefrontShopPicks(100), getStorefrontCatalogue(250, 1)]);
  const inStock = catalogueProducts.filter((product) => product.availability === "in_stock");
  const eligible = inStock;
  const shuffled = [...eligible];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  const products = shuffled.slice(0, 24);
  const discountedProducts = fullCatalogue.products.flatMap((product) => {
    const promotion = homepagePromotions[product.sku ?? ""];
    if (!promotion || product.availability === "out_of_stock" || product.availability === "discontinued") return [];
    return [{ product, ...promotion }];
  });
  const brands = Array.from(new Set(fullCatalogue.products.map((product) => product.brand).filter((brand): brand is string => Boolean(brand)))).slice(0, 12);
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> THE PROJECT WORKBENCH <span className="eyebrow-index">01 / 04</span></div>
            <h1>Need a hand with your next <span className="hero-build-highlight">build</span>?</h1>
            <p className="hero-description">Stuck on a project? Need help with a build, or getting close to a deadline? Let us help you turn the idea into something that works.</p>
            <div className="hero-actions">
              <Link href="/shop/projects" className="button button-primary">Explore projects <ArrowRightIcon /></Link>
              <Link href="/shop/support" className="text-link">Get project help <ArrowRightIcon /></Link>
            </div>
            <div className="hero-footnote"><span className="status-pip" /> Kundu Electronics <span className="hero-footnote-separator">·</span> Khulna, Bangladesh</div>
          </div>
          <HomeProjectShowcase />
        </div>
        <div className="hero-bottom-rule"><div className="container"><span>COMPONENTS / PROTOTYPING / DISCOVERY</span><span>PARTS / BOARDS / TOOLS</span></div></div>
      </section>

      <section className="container trust-strip" aria-label="Why shop with us">
        <div className="trust-item kc-card"><b aria-hidden="true">✓</b><div><strong><T k="trust.pickup" /></strong><span>Pocket Gate, KUET</span></div></div>
        <div className="trust-item kc-card"><b aria-hidden="true">৳</b><div><strong><T k="trust.pricing" /></strong><span>Prices in BDT</span></div></div>
        <div className="trust-item kc-card"><b aria-hidden="true">●</b><div><strong><T k="trust.stock" /></strong><span>Updated regularly</span></div></div>
        <div className="trust-item kc-card"><b aria-hidden="true">?</b><div><strong><T k="trust.support" /></strong><span>Ask on WhatsApp</span></div></div>
      </section>

      {products.length > 0 && <Reveal><section className="container featured-products"><div className="section-heading"><div><span className="section-kicker">IN-STOCK COMPONENTS</span><h2>From the catalogue</h2><p className="catalogue-scroll-hint">A rotating selection of products currently marked in stock.</p></div><a href={SHOP_PRODUCTS_URL} className="underlined-link">View all <ArrowRightIcon /></a></div><HomeProductCarousel>{products.map((product, index) => <ProductCard key={product.id} product={product} purchase="quick" priority={index < 4} />)}</HomeProductCarousel></section></Reveal>}

      <Reveal><DealsSection deals={discountedProducts.map(({ product, previousPriceBdt, discountedPriceBdt }) => ({ product, previousPriceBdt, discountedPriceBdt }))} endsAt={features.dealEndsAt} /></Reveal>

      <RecentlyViewed limit={4} />

      {fullCatalogue.totalCount > 0 && <Reveal><section className="container stat-strip" aria-label="Catalogue at a glance">
        <div className="stat-card kc-card"><strong><CountUp value={fullCatalogue.totalCount} /></strong><span>Products listed</span></div>
        <div className="stat-card kc-card"><strong><CountUp value={fullCatalogue.categories.length} /></strong><span>Categories</span></div>
        <div className="stat-card kc-card"><strong><CountUp value={inStock.length} /></strong><span>In stock picks</span></div>
      </section></Reveal>}

      {brands.length > 0 && <section className="container section-block" aria-labelledby="brands-title"><div className="section-head"><h2 id="brands-title">Brands in the catalogue</h2></div><div className="brand-chips">{brands.map((brand) => <span className="brand-chip" key={brand}>{brand}</span>)}</div></section>}

      <section className="principles-section container">
        <div className="section-kicker">03 — THE KUNDU STANDARD</div>
        <div className="principles-grid">
          <article><span className="principle-number">01</span><h3>Clear product details</h3><p>Technical information will be shown when it is available and verified—not guessed.</p></article>
          <article><span className="principle-number">02</span><h3>Transparent pricing</h3><p>Customer-facing prices will come from the approved selling-price catalogue.</p></article>
          <article><span className="principle-number">03</span><h3>Human payment checks</h3><p>Manual mobile payments will remain pending until the transaction is checked by the shop.</p></article>
        </div>
      </section>

      <Reveal><section className="container section-block" aria-labelledby="assurance-title">
        <div className="section-head"><div><span className="section-kicker">BUY WITH CONFIDENCE</span><h2 id="assurance-title">Clear policies, human support</h2></div></div>
        <div className="guarantee-grid">
          <article className="guarantee-card kc-card"><h3>Check before you accept</h3><p>Inspect your order at delivery or pickup before accepting it. Contact us straight away if anything is wrong.</p></article>
          <article className="guarantee-card kc-card"><h3>Shipping and returns</h3><p>Read how delivery and returns work before you order.</p><Link className="text-link" href="/shop/shipping-returns">Shipping and returns <ArrowRightIcon /></Link></article>
          <article className="guarantee-card kc-card"><h3>Bulk or project orders</h3><p>Need many pieces or a full parts list? Send us the details for a quote.</p><Link className="text-link" href="/shop/bulk-order">Bulk order inquiry <ArrowRightIcon /></Link></article>
        </div>
      </section></Reveal>
      <HomeReviews />
      <LocationCard />
      <Reveal><section className="container section-block" aria-labelledby="faq-teaser-title"><div className="section-head"><h2 id="faq-teaser-title"><T k="faq.title" /></h2><Link className="underlined-link" href="/shop/faq">All questions <ArrowRightIcon /></Link></div><FaqList limit={4} /></section></Reveal>
      <HomeContactSection />
    </>
  );
}
