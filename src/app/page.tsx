import { randomInt } from "node:crypto";
import Link from "next/link";
import { HomeProjectShowcase } from "@/components/home-project-showcase";
import { HomeProductCarousel } from "@/components/home-product-carousel";
import { ArrowRightIcon } from "@/components/icons";
import { getStorefrontCatalogue } from "@/data/storefront";
import { formatPriceBdt } from "@/lib/format";
import { ProductPhoto } from "@/components/product-photo";
import { HomeReviews } from "@/components/home-reviews";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { products: catalogueProducts } = await getStorefrontCatalogue(250);
  const inStock = catalogueProducts.filter((product) => product.availability === "in_stock");
  const lowStock = catalogueProducts.filter((product) => product.availability === "low_stock");
  const eligible = inStock.length >= 8 ? inStock : [...inStock, ...lowStock];
  const shuffled = [...eligible];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  const products = shuffled.slice(0, 8);
  const discountedProducts = catalogueProducts.filter((product) => product.priceBdt !== null && product.compareAtPriceBdt !== null && product.compareAtPriceBdt !== undefined && product.compareAtPriceBdt > product.priceBdt && product.availability !== "out_of_stock").slice(0, 4);
  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> THE PROJECT WORKBENCH <span className="eyebrow-index">01 / 04</span></div>
            <h1>Make your next idea <em>real.</em></h1>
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

      {products.length > 0 && <section className="container featured-products"><div className="section-heading"><div><span className="section-kicker">SHOP PICKS</span><h2>From the catalogue</h2><p className="catalogue-scroll-hint">A rotating selection of products currently marked in stock.</p></div><Link href="/shop" className="underlined-link">View all <ArrowRightIcon /></Link></div><HomeProductCarousel>{products.map((product) => <Link href={`/products/${product.slug}`} key={product.id} className="preview-product"><div className="preview-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /></div><span>{product.name}</span><strong>{formatPriceBdt(product.priceBdt)}</strong></Link>)}</HomeProductCarousel><div className="home-explore-row"><Link className="home-explore-link" href="/shop">Explore more items <ArrowRightIcon /></Link></div></section>}

      {discountedProducts.length > 0 && <section className="container home-deals-section"><div className="section-heading"><div><span className="section-kicker">LIMITED-TIME OFFERS</span><h2>Deals worth picking up</h2><p className="catalogue-scroll-hint">Genuine discounts on selected products. Prices shown in BDT.</p></div><Link href="/shop" className="underlined-link">Shop all <ArrowRightIcon /></Link></div><div className="home-deals-grid">{discountedProducts.map((product) => <Link href={`/products/${product.slug}`} key={product.id} className="home-deal-card"><div className="home-deal-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /><span className="home-deal-badge">{Math.round((1 - product.priceBdt! / product.compareAtPriceBdt!) * 100)}% OFF</span></div><span className="home-deal-name">{product.name}</span><div className="home-deal-prices"><strong>{formatPriceBdt(product.priceBdt!)}</strong><del>{formatPriceBdt(product.compareAtPriceBdt!)}</del></div></Link>)}</div></section>}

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
