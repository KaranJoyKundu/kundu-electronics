import Link from "next/link";
import { HomeProjectShowcase } from "@/components/home-project-showcase";
import { HomeProductCarousel } from "@/components/home-product-carousel";
import { ArrowRightIcon } from "@/components/icons";
import { getPublicCheckoutConfig, getStorefrontCatalogue, getStorefrontProductsBySkus } from "@/data/storefront";
import { formatPriceBdt } from "@/lib/format";
import { ProductPhoto } from "@/components/product-photo";
import { ProductPurchaseControl } from "@/components/cart/product-purchase-control";
import { HomeReviews } from "@/components/home-reviews";
import { business } from "@/config/business";
import { ProjectArtwork, type ProjectKind } from "@/components/project-artwork";

export const dynamic = "force-dynamic";

const shopCategories = [
  { title: "ICs", query: "IC", detail: "Logic, timer and interface chips" },
  { title: "Transistors", query: "transistor", detail: "BJTs, MOSFETs and switching parts" },
  { title: "Capacitors", query: "capacitor", detail: "Ceramic and electrolytic" },
  { title: "Resistors", query: "resistor", detail: "Individual values and assortments" },
  { title: "Sensors", query: "sensor", detail: "Measure, detect and control" },
  { title: "Batteries", query: "battery", detail: "Cells, holders and power" },
  { title: "Modules", query: "module", detail: "Ready-to-use boards and interfaces" },
  { title: "Tools", query: "tool", detail: "Soldering and workshop essentials" },
];

export default async function HomePage() {
  const [catalogue, kitProducts, checkout] = await Promise.all([
    getStorefrontCatalogue(250, 1),
    getStorefrontProductsBySkus(["LFR-T1", "SB-T1", "RC-T1"]),
    getPublicCheckoutConfig(),
  ]);
  const kitKinds: Record<string, ProjectKind> = { "LFR-T1": "lfr", "SB-T1": "soccerbot", "RC-T1": "rc" };
  const homeKits = kitProducts.filter((product) => product.sku && kitKinds[product.sku]);
  const paymentNames = checkout.paymentMethods.map((method) => method.method === "bkash" ? "bKash" : "Nagad");
  const paymentLabel = ["Cash on delivery", ...paymentNames].join(", ");
  const inStock = catalogue.products
    .filter((product) => product.availability === "in_stock" && product.priceBdt !== null && !/duplicate/i.test(product.name))
    .slice(0, 12);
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
  const discountedProducts = catalogue.products
    .filter((product) => homepagePromotions[product.sku ?? ""] !== undefined
      && product.availability !== "out_of_stock" && product.availability !== "discontinued")
    .map((product) => ({
      ...product,
      dealPreviousPriceBdt: homepagePromotions[product.sku ?? ""].previousPriceBdt,
      dealDiscountedPriceBdt: homepagePromotions[product.sku ?? ""].discountedPriceBdt,
    }))
    .sort((a, b) => ((b.dealPreviousPriceBdt - b.dealDiscountedPriceBdt) / b.dealPreviousPriceBdt)
      - ((a.dealPreviousPriceBdt - a.dealDiscountedPriceBdt) / a.dealPreviousPriceBdt));

  return (
    <>
      <section className="container home-category-section" aria-labelledby="home-category-title">
        <div className="home-intro">
          <p>Electronic components in Khulna</p>
          <h1 id="home-category-title">Parts for your next project.</h1>
          <span>Browse the essentials, find a component by name, or ask us for help with your build.</span>
        </div>
        <div className="home-category-grid">
          {shopCategories.map((category) => (
            <Link href={"/shop?query=" + encodeURIComponent(category.query)} className="home-category-card" key={category.title}>
              <span>{category.title}</span>
              <small>{category.detail}</small>
              <ArrowRightIcon />
            </Link>
          ))}
        </div>
      </section>

      {inStock.length > 0 && <section className="container featured-products home-in-stock" aria-labelledby="home-stock-title">
        <div className="section-heading"><div><h2 id="home-stock-title">From the catalogue</h2><p className="catalogue-scroll-hint">In-stock components ready for your next build.</p></div><Link href="/shop" className="underlined-link">Shop all components <ArrowRightIcon /></Link></div>
        <HomeProductCarousel>{inStock.map((product) => (
          <article className="home-product-card" key={product.id}>
            <Link href={"/products/" + product.slug} className="home-product-link">
              <div className="preview-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /></div>
              <h3>{product.name}</h3>
            </Link>
            <div className="home-product-meta"><strong>{formatPriceBdt(product.priceBdt)}</strong><span>In stock</span></div>
            <ProductPurchaseControl productId={product.id} basePriceBdt={product.priceBdt} orderable={product.orderable === true || product.availability === "in_stock"} enquiryOnly={false} variants={[]} />
          </article>
        ))}</HomeProductCarousel>
      </section>}

      {discountedProducts.length > 0 && <section className="container home-deals-section" aria-label="Discounted products">
        <div className="section-heading"><div><h2>Special offers</h2><p className="catalogue-scroll-hint">Reduced prices on selected components.</p></div><Link href="/shop" className="underlined-link">Shop all offers <ArrowRightIcon /></Link></div>
        <div className="home-deals-grid">{discountedProducts.map((product) => <Link href={"/products/" + product.slug} key={product.id} className="home-deal-card"><div className="home-deal-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /><span className="home-deal-badge">{Math.round((1 - product.dealDiscountedPriceBdt / product.dealPreviousPriceBdt) * 100)}% OFF</span></div><span className="home-deal-name">{product.name}</span><div className="home-deal-prices"><strong>{formatPriceBdt(product.dealDiscountedPriceBdt)}</strong><del>{formatPriceBdt(product.dealPreviousPriceBdt)}</del></div><span className="home-deal-saving">Save {formatPriceBdt(product.dealPreviousPriceBdt - product.dealDiscountedPriceBdt)}</span></Link>)}</div>
      </section>}

      {homeKits.length > 0 && <section className="container home-kits-section" aria-labelledby="home-kits-title">
        <div className="section-heading"><div><h2 id="home-kits-title">Project kits</h2><p className="catalogue-scroll-hint">Complete packages for line follower, soccer bot and RC builds.</p></div><Link href="/projects" className="underlined-link">Compare all kits <ArrowRightIcon /></Link></div>
        <div className="home-kits-grid">{homeKits.map((product) => <article className="home-kit-card" key={product.id}>
          <Link href={"/products/" + product.slug} className="home-kit-link"><div className="home-kit-image"><ProjectArtwork kind={kitKinds[product.sku ?? ""]} /></div><h3>{product.name}</h3></Link>
          <div className="home-kit-meta"><strong>{formatPriceBdt(product.priceBdt)}</strong><span>Build to order</span></div>
          <ProductPurchaseControl productId={product.id} basePriceBdt={product.priceBdt} orderable={product.orderable === true} enquiryOnly={!checkout.checkoutEnabled || product.orderable !== true} preorder={true} variants={[]} />
        </article>)}</div>
      </section>}

      <section className="container home-projects-section" aria-labelledby="home-projects-title">
        <div className="section-heading"><div><h2 id="home-projects-title">Projects from the workshop</h2><p className="catalogue-scroll-hint">See completed builds and the work behind our project kits.</p></div><Link href="/projects" className="underlined-link">Explore projects <ArrowRightIcon /></Link></div>
        <HomeProjectShowcase />
      </section>

      <section className="home-ordering-section" aria-label="Ordering information">
        <div className="container home-ordering-row">
          <div><strong>Pickup</strong><span>Pocket Gate, KUET, Khulna</span></div>
          <div><strong>Opening hours</strong><span>{business.contact.openingHours}</span></div>
          <div><strong>Payment</strong><span>{paymentLabel}</span></div>
          <div><strong>Delivery</strong><span>Khulna-area delivery options shown at checkout</span></div>
          <div><strong>At delivery</strong><span>Check your order before accepting it</span></div>
        </div>
      </section>

      <HomeReviews />

      <section className="home-contact-section">
        <div className="container home-contact-inner">
          <div><h2>Looking for a part?</h2><p>Send us the part number, a photo or your project details. We will help you find the right component and check availability.</p></div>
          <div className="home-contact-actions"><a className="button button-primary" href={business.contact.whatsappUrl} target="_blank" rel="noreferrer">WhatsApp us <ArrowRightIcon /></a><Link href="/contact" className="text-link">Contact details <ArrowRightIcon /></Link></div>
          <div className="home-contact-details"><span>{business.contact.publicPhoneDisplay}</span><span>{business.contact.publicAddress}</span><span>{business.contact.publicEmail}</span></div>
        </div>
      </section>
    </>
  );
}
