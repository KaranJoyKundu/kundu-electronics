import type { Metadata } from "next";
import Link from "next/link";
import { ProductPurchaseControl } from "@/components/cart/product-purchase-control";
import { notFound } from "next/navigation";
import { getPublicCheckoutConfig, getStorefrontCatalogue, getStorefrontProduct, getStorefrontProductDetails } from "@/data/storefront";
import { Breadcrumbs } from "@/components/shop/breadcrumbs";
import { ProductCard } from "@/components/shop/product-card";
import { ImageZoom, ProductActions, StickyBuyBar } from "@/components/shop/product-extras";
import { RecentTracker, RecentlyViewed } from "@/components/shop/recently-viewed";
import { JsonLd } from "@/components/ui/json-ld";
import { homepagePromotions } from "@/config/promotions";
import { SHOP_PRODUCTS_URL, SITE_ORIGIN } from "@/config/links";
import { formatPriceBdt } from "@/lib/format";
import { ProductPhoto } from "@/components/product-photo";
import { getProductImageAttribution } from "@/lib/catalog/image-attributions";
import { getTechnicalContent } from "@/lib/catalog/technical-content";
import { PRODUCT_IMAGE_PATHS } from "@/lib/product-image-paths";

const availabilityLabels: Record<string, string> = {
  unknown: "Contact us to confirm availability",
  availability_on_request: "Contact us to confirm availability",
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  backorder: "Backorder",
  discontinued: "Discontinued",
  build_to_order: "Pre-order, next stock drop in 7 to 14 days",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);
  if (!product) return { title: "Product not found" };

  const availabilityCopy = product.availability === "in_stock" ? "Available to order" : product.availability === "low_stock" ? "Limited stock" : product.availability === "out_of_stock" ? "Currently out of stock" : "Contact the shop to confirm availability";
  const description = `${product.name} price in Bangladesh. ${availabilityCopy} from Kundu Electronics in Khulna. ${product.summary ?? "Check product details and compatibility before ordering."}`.slice(0, 300);
  const productImage = PRODUCT_IMAGE_PATHS[product.sku ?? ""] ?? product.images?.[0]?.src ?? "/images/brand/logo.png";
  return {
    title: product.name,
    description,
    openGraph: {
      title: `${product.name} | Kundu Electronics`,
      description,
      type: "website",
      images: [{ url: productImage, alt: product.name }],
    },
    twitter: { card: "summary_large_image", title: `${product.name} | Kundu Electronics`, description, images: [productImage] },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);
  if (!product) notFound();
  const [details, checkout, catalogue] = await Promise.all([getStorefrontProductDetails(product.id), getPublicCheckoutConfig(), getStorefrontCatalogue(250, 1)]);
  const related = catalogue.products.filter((item) => item.id !== product.id && item.categorySlug === product.categorySlug).slice(0, 4);
  const enquiryMessage = encodeURIComponent(`Hello Kundu Electronics, I am interested in ${product.name} (${product.sku || product.id}). Could you confirm current availability?`);
  const whatsappUrl = `https://wa.me/8801570263442?text=${enquiryMessage}`;
  const productDescription = product.categorySlug === "project-kits" && product.description
    ? product.description.replace(/\n\nESTIMATED PACKAGE COST:.*$/i, "").trimEnd()
    : product.description;
  const isPreorder = product.orderable === true && (product.availability === "out_of_stock" || product.availability === "build_to_order");
  const promotion = homepagePromotions[product.sku ?? ""];
  const imageAttribution = getProductImageAttribution(product.sku ?? "");
  const technical = getTechnicalContent(product, details.specifications.map((item) => ({ label: item.label, value: item.value, unit: item.unit ?? undefined })));

  return (
    <section className="container simple-page product-page">
      <Breadcrumbs items={[{ label: "Home", href: "/shop" }, { label: "Shop", href: SHOP_PRODUCTS_URL, external: true }, { label: product.name }]} />
      <RecentTracker product={product} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Product", name: product.name, sku: product.sku || undefined, brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined, description: product.summary ?? product.description, image: [PRODUCT_IMAGE_PATHS[product.sku ?? ""] ?? product.images?.[0]?.src ?? "/images/brand/logo.png"].map((src) => src.startsWith("http") ? src : SITE_ORIGIN + src), offers: product.priceBdt === null ? undefined : { "@type": "Offer", priceCurrency: "BDT", price: promotion ? promotion.discountedPriceBdt : product.priceBdt, availability: product.availability === "in_stock" || product.availability === "low_stock" ? "https://schema.org/InStock" : product.availability === "out_of_stock" ? "https://schema.org/OutOfStock" : product.availability === "build_to_order" ? "https://schema.org/PreOrder" : "https://schema.org/LimitedAvailability", url: `${SITE_ORIGIN}/shop/products/${product.slug}`, seller: { "@type": "Organization", name: "Kundu Electronics" } } }} />
      <div className="product-detail-grid">
        <div className="product-gallery">
          <ImageZoom label={`${product.name}, enlarge image`}><div className="product-detail-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} sizes="(max-width: 760px) 100vw, 50vw" /></div></ImageZoom>
          {imageAttribution ? <details className="product-image-attribution"><summary>Photo attribution</summary><p>{imageAttribution.name}. Photo by {imageAttribution.author}, {imageAttribution.license}. <a href={imageAttribution.source} target="_blank" rel="noopener noreferrer">Source</a>{imageAttribution.licenseUrl ? <> · <a href={imageAttribution.licenseUrl} target="_blank" rel="noopener noreferrer">Licence</a></> : null}. Cropped from the original image.</p></details> : null}
        </div>
        <div className="product-information">
          <span className="section-kicker">{product.categorySlug.replaceAll("-", " ")}</span>
          <h1>{product.name}</h1>
          {product.sku ? <p className="product-sku">SKU: {product.sku}</p> : null}
          {promotion ? <div className="product-promotion-prices" aria-label="Special offer">
            <p className="product-price product-promotion-current">{formatPriceBdt(promotion.discountedPriceBdt)}</p>
            <p className="product-promotion-previous"><del>{formatPriceBdt(promotion.previousPriceBdt)}</del><span className="product-promotion-badge">{Math.round((1 - promotion.discountedPriceBdt / promotion.previousPriceBdt) * 100)}% OFF</span></p>
            <p className="product-promotion-saving">You save {formatPriceBdt(promotion.previousPriceBdt - promotion.discountedPriceBdt)}</p>
          </div> : <p className={product.categorySlug === "project-kits" ? "product-price project-preorder-price" : "product-price"}>{formatPriceBdt(product.priceBdt)}</p>}
          {isPreorder ? <p className="project-preorder-note">You can pre-order this {product.categorySlug === "project-kits" ? "kit" : "item"} now. The next stock drop is expected in 7–14 days, and your order reserves it from that drop. Online payment becomes available when the stock arrives.</p> : null}
          <p className="product-availability">{isPreorder ? "Pre-order · next stock drop in 7–14 days" : product.availability === "low_stock" && details.availableQuantity !== null && details.availableQuantity > 0 ? `Only ${details.availableQuantity.toLocaleString("en-BD")} left` : availabilityLabels[product.availability] ?? availabilityLabels.unknown}</p>
          {product.summary ? <p className="simple-lead">{product.summary}</p> : null}
          {productDescription ? <p className={product.categorySlug === "project-kits" ? "project-kit-description" : undefined}>{productDescription}</p> : null}
          {!product.summary && !product.description && details.specifications.length === 0 ? (
            <p className="product-details-pending">Need more information? Contact us to confirm the exact version, specifications and compatibility before ordering.</p>
          ) : null}
          {product.sku === "P091" ? <p className="bulk-unit-note">This 1kΩ resistor listing is labelled as a 5,000-piece box and currently shows ৳1. Please confirm whether ৳1 is per resistor or for the full box before ordering.</p> : /(box|kit|bundle|pack|pcs|assorted|roll)/i.test(product.name) ? <p className="bulk-unit-note">For this pack or set, please contact us to confirm the included quantity and whether the listed price is per piece or per pack before ordering.</p> : null}
          <div id="buy-box"><ProductPurchaseControl productId={product.id} basePriceBdt={product.priceBdt} orderable={product.orderable === true} enquiryOnly={!checkout.checkoutEnabled} preorder={isPreorder} variants={details.variants} /></div>
          <Link className="button button-outline" href={whatsappUrl} target="_blank" rel="noopener noreferrer">{product.availability === "out_of_stock" ? "Ask about restock on WhatsApp ↗" : "Ask about this product on WhatsApp ↗"}</Link>
          <ProductActions product={product} />
          <ul className="product-trust"><li>Pickup in Khulna, or delivery options at checkout</li><li>Stock status shown on every item</li><li>Free help choosing the right part</li></ul>
          <p className="product-order-note">{isPreorder ? "This item is available to pre-order now. The next stock drop is expected in 7–14 days; online payment opens when the stock arrives." : "Stock status can change. Please contact us before visiting to confirm availability."}</p>
        </div>
      </div>
      <section className="product-technical" aria-labelledby="product-technical-title">
        <div className="product-technical-heading">
          <p>Product information</p>
          <h2 id="product-technical-title">Technical details</h2>
          <span>Specifications and practical guidance for selecting and using this component.</span>
        </div>
        <div className="product-technical-overview">
          <h3>Overview</h3>
          <p>{technical.overview}</p>
        </div>
        {technical.specifications.length > 0 ? <section className="product-technical-specs">
          <h3>Technical specifications</h3>
          <dl>{technical.specifications.map((item, index) => <div key={item.label + index}><dt>{item.label}</dt><dd>{item.value}{item.unit ? " " + item.unit : ""}</dd></div>)}</dl>
        </section> : null}
        <div className="product-technical-columns">
          <section><h3>Key features</h3><ul>{technical.features.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section><h3>Typical applications</h3><ul>{technical.applications.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section><h3>Compatibility &amp; use notes</h3><ul>{technical.compatibility.map((item) => <li key={item}>{item}</li>)}</ul></section>
        </div>
        {technical.documentation ? <div className="product-technical-docs">
          <div><h3>Documentation</h3><p>Manufacturer or technical reference for this component family.</p></div>
          <a href={technical.documentation.url} target="_blank" rel="noopener noreferrer">{technical.documentation.label} ↗</a>
        </div> : null}
      </section>
      {related.length > 0 && <section className="strip-section" aria-labelledby="related-title"><div className="section-head"><h2 id="related-title">Related products</h2></div><div className="strip-grid">{related.map((item) => <ProductCard key={item.id} product={item} purchase="quick" />)}</div></section>}
      <RecentlyViewed excludeId={product.id} limit={4} />
      <StickyBuyBar product={product} anchorId="buy-box" />
    </section>
  );
}
