import Link from "next/link";
import { business } from "@/config/business";
import { SHOP_PRODUCTS_URL } from "@/config/links";

export default function NotFound() {
  return (
    <section className="container simple-page nf-wrap">
      <span className="section-kicker">404 / NOT FOUND</span>
      <div className="nf-code" aria-hidden="true">404</div>
      <h1>This page is not available.</h1>
      <p className="simple-lead">The link may be outdated, or the product has not been published in the catalogue. Try one of these instead.</p>
      <div className="nf-actions">
        <a href={SHOP_PRODUCTS_URL} className="button button-primary">Browse the shop</a>
        <Link href="/shop" className="button button-outline">Shop home</Link>
        <Link href="/shop/faq" className="button button-outline">FAQ</Link>
        <a href={business.contact.whatsappUrl} className="button button-outline" target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
      </div>
    </section>
  );
}
