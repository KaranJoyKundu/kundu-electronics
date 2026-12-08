import type { Metadata } from "next";
import Link from "next/link";
import { ProductPurchaseControl } from "@/components/cart/product-purchase-control";
import { notFound } from "next/navigation";
import { getPublicCheckoutConfig, getStorefrontProduct, getStorefrontProductDetails } from "@/data/storefront";
import { formatPriceBdt } from "@/lib/format";
import { ProductPhoto } from "@/components/product-photo";
import { getProductImageAttribution } from "@/lib/catalog/image-attributions";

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

  const description = product.summary
    ?? `View ${product.name} (${product.sku}) in the Kundu Electronics catalogue. Confirm the latest price, exact version and availability with the shop before ordering.`;
  return {
    title: product.name,
    description,
    openGraph: {
      title: `${product.name} | Kundu Electronics`,
      description,
      type: "website",
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getStorefrontProduct(slug);
  if (!product) notFound();
  const [details, checkout] = await Promise.all([getStorefrontProductDetails(product.id), getPublicCheckoutConfig()]);
  const enquiryMessage = encodeURIComponent(`Hello Kundu Electronics, I am interested in ${product.name} (${product.sku || product.id}). Could you confirm current availability?`);
  const whatsappUrl = `https://wa.me/8801570263442?text=${enquiryMessage}`;
  const productDescription = product.categorySlug === "project-kits" && product.description
    ? product.description.replace(/\n\nESTIMATED PACKAGE COST:.*$/i, "").trimEnd()
    : product.description;
  const isPreorder = product.orderable === true && (product.availability === "out_of_stock" || product.availability === "build_to_order");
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
  const promotion = homepagePromotions[product.sku ?? ""];
  const imageAttribution = getProductImageAttribution(product.sku ?? "");

  return (
    <section className="container simple-page product-page">
      <div className="breadcrumb"><a href="/shop">Shop</a><span>/</span><span>{product.name}</span></div>
      <div className="product-detail-grid">
        <div className="product-gallery">
          <div className="product-detail-image"><ProductPhoto name={product.name} sku={product.sku} category={product.categorySlug} imageSrc={product.images?.[0]?.src} /></div>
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
          <p className="product-availability">{isPreorder ? "Pre-order · next stock drop in 7–14 days" : availabilityLabels[product.availability] ?? availabilityLabels.unknown}</p>
          {product.summary ? <p className="simple-lead">{product.summary}</p> : null}
          {productDescription ? <p className={product.categorySlug === "project-kits" ? "project-kit-description" : undefined}>{productDescription}</p> : null}
          {!product.summary && !product.description && details.specifications.length === 0 ? (
            <p className="product-details-pending">Need more information? Contact us to confirm the exact version, specifications and compatibility before ordering.</p>
          ) : null}
          {product.sku === "P091" ? <p className="bulk-unit-note">This 1kΩ resistor listing is labelled as a 5,000-piece box and currently shows ৳1. Please confirm whether ৳1 is per resistor or for the full box before ordering.</p> : /(box|kit|bundle|pack|pcs|assorted|roll)/i.test(product.name) ? <p className="bulk-unit-note">For this pack or set, please contact us to confirm the included quantity and whether the listed price is per piece or per pack before ordering.</p> : null}
          <ProductPurchaseControl productId={product.id} basePriceBdt={product.priceBdt} orderable={product.orderable === true} enquiryOnly={!checkout.checkoutEnabled} preorder={isPreorder} variants={details.variants} />
          <Link className="button button-outline" href={whatsappUrl} target="_blank" rel="noopener noreferrer">Ask about this product on WhatsApp ↗</Link>
          <p className="product-order-note">{isPreorder ? "This item is available to pre-order now. The next stock drop is expected in 7–14 days; online payment opens when the stock arrives." : "Stock status can change. Please contact us before visiting to confirm availability."}</p>
          {details.specifications.length > 0 ? <section className="product-detail-section"><h2>Specifications</h2><dl>{details.specifications.map((item) => <div key={item.id}><dt>{item.label}</dt><dd>{item.value}{item.unit ? ` ${item.unit}` : ""}</dd></div>)}</dl></section> : null}
        </div>
      </div>
    </section>
  );
}
