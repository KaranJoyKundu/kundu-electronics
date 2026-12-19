import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/shop/breadcrumbs";
import { FaqList } from "@/components/shop/faq-list";
import { business } from "@/config/business";

export const metadata: Metadata = { title: "Frequently asked questions", description: "Pickup, stock, payment, delivery and ordering questions answered by Kundu Electronics in Khulna." };

export default function FaqPage() {
  return (
    <section className="container simple-page">
      <Breadcrumbs items={[{ label: "Home", href: "/shop" }, { label: "FAQ" }]} />
      <span className="section-kicker">HELP CENTRE</span>
      <h1>Frequently asked questions</h1>
      <p className="simple-lead">Quick answers about stock, payment, pickup and delivery.</p>
      <FaqList />
      <p style={{ marginTop: 32 }}>Still need help? <a className="text-link" href={business.contact.whatsappUrl} target="_blank" rel="noopener noreferrer">Ask on WhatsApp ↗</a> or visit the <Link className="text-link" href="/shop/support">support page</Link>.</p>
    </section>
  );
}
