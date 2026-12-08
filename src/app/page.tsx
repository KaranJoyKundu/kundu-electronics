import { randomInt } from "node:crypto";
import Link from "next/link";
import { HomeProjectShowcase } from "@/components/home-project-showcase";
import { HomeProductCarousel } from "@/components/home-product-carousel";
import { ArrowRightIcon } from "@/components/icons";
import { getStorefrontCatalogue, getStorefrontShopPicks } from "@/data/storefront";
import { formatPriceBdt } from "@/lib/format";
import { ProductPhoto } from "@/components/product-photo";
import { HomeReviews } from "@/components/home-reviews";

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
  const homepagePromotions: Record<string, { previousPriceBdt: number; discountedPriceBdt: number }> = {
    P019: { previousPriceBdt: 720, discountedPriceBdt: 550 },
    P020: { previousPriceBdt: 1090, discountedPriceBdt: 750 },
    P021: { previousPriceBdt: 570, discountedPriceBdt: 450 },
    P023: { previousPriceBdt: 640, discountedPriceBdt: 560 },
    P024: { previousPriceBdt: 970, discountedPriceBdt: 860 },
    P025: { previousPriceBdt: 1190, discountedPriceBdt: 920 },
    P026: { previousPriceBdt: 720, discountedPriceBdt: 480 },
    P027: { previousPriceBdt: 930, discountedPriceBdt: 670 },
    P028: { previousPriceBdt: 420, discountedPriceBdt: 360 },
  };
  const discountedProducts = fullCatalogue.products.flatMap((product) => {
    const promotion = homepagePromotions[product.sku ?? ""];
    if (!promotion || product.availability === "out_of_stock" || product.availability === "discontinued") return [];
    return [{ product, ...promotion }];
  });
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> THE PROJECT WORKBENCH <span className="eyebrow-index">01 / 04</span></div>
            <h1>Need a hand with your next build?</h1>
            <p className="hero-description">Stuck on a project? Need help with a build, or getting close to a deadline? Let us help you turn the idea into something that works.</p>
            <div className="hero-actions">
              <Link href="/projects" className="button button-primary">Explore projects <ArrowRightIcon /></Link>
              <Link href="/support" className="text-link">Get project help <ArrowRightIcon /></Link>
            </div>
            <div className="hero-footnote"><span className="status-pip" /> Kundu Electronics <span className="hero-footnote-separator">·</span> Khulna, Bangladesh</div>
          </div>
          <HomeProjectShowcase />
        </div>
        <div className="hero-bottom-rule"><div className="container"><span>COMPONENTS / PROTOTYPING / DISCOVERY</span><span>PARTS / BOARDS / TOOLS</span></div></div>
      </section>

      {products.length > 0 && <section className="container featured-products"><div className="section-heading"><div><span className="section-kicker">SHOP PICKS</span><h2>From the catalogue</h2><p className="catalogue-scroll-hint">A rotating selection of products currently marked in stock.</p></div><Link href="/shop" className="underlined-link">View all <ArrowRightIcon /></Link></div><HomeProductCarousel>{products.map((product) => <Link href={`/products/${product.slug}`} key={product.id} className="preview-product"><div className="preview-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /></div><span>{product.name}</span><strong>{formatPriceBdt(product.priceBdt)}</strong></Link>)}</HomeProductCarousel></section>}

      <section className="container home-deals-section" aria-label="Discounted products">
        <div className="section-heading"><div><span className="section-kicker">LIMITED-TIME OFFERS</span><h2>Deals worth picking up</h2><p className="catalogue-scroll-hint">Up to six genuine product discounts, with clear savings and current prices.</p></div><Link href="/shop" className="underlined-link">Shop all <ArrowRightIcon /></Link></div>
        {discountedProducts.length > 0 ? <div className="home-deals-grid">{discountedProducts.map(({ product, previousPriceBdt, discountedPriceBdt }) => <Link href={"/products/" + product.slug} key={product.id} className="home-deal-card"><div className="home-deal-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /><span className="home-deal-badge">{Math.round((1 - discountedPriceBdt / previousPriceBdt) * 100)}% OFF</span></div><span className="home-deal-name">{product.name}</span><div className="home-deal-prices"><strong>{formatPriceBdt(discountedPriceBdt)}</strong><del>{formatPriceBdt(previousPriceBdt)}</del></div><span className="home-deal-saving">Save {formatPriceBdt(previousPriceBdt - discountedPriceBdt)}</span></Link>)}</div> : <div className="home-deals-empty"><div><strong>No active discounts just yet.</strong><p>When a product is genuinely marked down, it will appear here with its previous price and exact savings.</p></div><Link href="/shop" className="text-link">Browse the catalogue <ArrowRightIcon /></Link></div>}
      </section>

      <section className="principles-section container">
        <div className="section-kicker">03 — THE KUNDU STANDARD</div>
        <div className="principles-grid">
          <article><span className="principle-number">01</span><h3>Clear product details</h3><p>Technical information will be shown when it is available and verified—not guessed.</p></article>
          <article><span className="principle-number">02</span><h3>Transparent pricing</h3><p>Customer-facing prices will come from the approved selling-price catalogue.</p></article>
          <article><span className="principle-number">03</span><h3>Human payment checks</h3><p>Manual mobile payments will remain pending until the transaction is checked by the shop.</p></article>
        </div>
      </section>

      <HomeReviews />

      <section className="help-strip"><div className="container help-strip-inner"><div><span className="section-kicker">04 — NEED SOMETHING?</span><h2>Not sure which part you need?</h2><p>Get product guidance or ask about availability through the shop’s verified contact channels.</p></div><Link href="/contact" className="button button-outline">Contact the shop <ArrowRightIcon /></Link></div></section>
    </>
  );
}
