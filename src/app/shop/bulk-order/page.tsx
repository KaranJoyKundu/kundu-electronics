import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/shop/breadcrumbs";
import { BulkOrderForm } from "@/components/shop/bulk-order-form";

export const metadata: Metadata = { title: "Bulk order inquiry", description: "Send a parts list and quantities to Kundu Electronics for a bulk or project order quote." };

export default function BulkOrderPage() {
  return (
    <section className="container simple-page">
      <Breadcrumbs items={[{ label: "Home", href: "/shop" }, { label: "Bulk orders" }]} />
      <span className="section-kicker">SCHOOLS, CLUBS AND PROJECTS</span>
      <h1>Bulk order inquiry</h1>
      <p className="simple-lead">Tell us what you need and how many. We will reply with availability and a quote. Nothing is charged by sending this form.</p>
      <BulkOrderForm />
    </section>
  );
}
