import type { Metadata } from "next";
import Link from "next/link";
import { HomeReviews } from "@/components/home-reviews";

export const metadata: Metadata = {
  title: "Customer reviews · Kundu Electronics",
  description: "Verified feedback from customers with completed Kundu Electronics orders.",
};

export default function ReviewsPage() {
  return (
    <main className="simple-page">
      <section className="container">
        <div className="section-kicker">CUSTOMER FEEDBACK / VERIFIED ORDERS</div>
        <h1><span className="reviews-heading-accent">Built</span> trust, one order at a time.</h1>
        <p>Reviews are submitted from a customer’s order page after delivery and appear here once approved.</p>
        <p><Link className="underlined-link" href="/shop">Browse the catalogue ↗</Link></p>
      </section>
      <HomeReviews />
      <section className="container notice-panel">
        <h2>Leave a verified review</h2>
        <p>When your order is delivered, open its order-status page in the same browser and use the review link there. This keeps reviews tied to completed orders.</p>
        <Link href="/account" className="underlined-link">Open my account ↗</Link>
      </section>
    </main>
  );
}
