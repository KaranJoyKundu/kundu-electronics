import type { Metadata } from "next";
import Link from "next/link";
import { business } from "@/config/business";

export const metadata: Metadata = { title: "Support" };

export default function SupportPage() {
  return (
    <section className="container simple-page">
      <span className="section-kicker">WE ARE HERE TO HELP</span>
      <h1>Support</h1>
      <p className="simple-lead">Need help choosing a component or understanding a project requirement? Get in touch with the shop.</p>
      <div className="support-cards">
        <Link href="/shop/contact"><strong>Contact the shop</strong><span>{business.contact.publicPhoneDisplay} · {business.contact.publicEmail}</span></Link>
        <Link href="/shop/shipping-returns"><strong>Shipping & returns</strong><span>Read delivery and return information. →</span></Link>
        <Link href="/shop/feedback"><strong>Share feedback or a suggestion</strong><span>Tell us what worked well or what we can improve. →</span></Link>
      </div>
      <div className="notice-panel">
        <strong>{business.consultationLabel}</strong>
        <p><strong>Delivery:</strong> Standard delivery is free (৳0) and is estimated at 12–24 hours. Fast delivery costs ৳50 and is estimated at 1–2 hours. Both options are subject to stock, your Khulna-area address and confirmation by the shop. Pre-orders follow the 7–14 day stock-drop estimate shown on the product page.</p><p><strong>Returns:</strong> Please inspect your order before accepting it. Change-of-mind returns or exchanges are not accepted after inspection and acceptance; damaged or incorrect items should be reported before handover. Your rights under applicable Bangladesh law are not limited.</p><p><strong>Opening hours:</strong> Kundu Electronics is available 24/7 online. Delivery estimates still depend on address, stock and shop confirmation.</p><p><strong>Warranty:</strong> No separate warranty terms are currently published. Contact the shop for product-specific information.</p>
      </div>
    </section>
  );
}
