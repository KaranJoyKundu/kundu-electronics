import type { Metadata } from "next";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SHOP_PRODUCTS_URL } from "@/config/links";

export const metadata: Metadata = {
  title: "Customer reviews · Kundu Electronics",
  description: "Verified feedback from customers with completed Kundu Electronics orders.",
};

type PublicReview = { id: string; reviewer_display_name: string | null; rating: number; review_text: string | null; created_at: string };
type PublicStats = { completedOrders: number; customers: number; verifiedReviews: number };

export default async function ReviewsPage() {
  const supabase = await createServerSupabaseClient();
  let stats: PublicStats = { completedOrders: 0, customers: 0, verifiedReviews: 0 };
  let reviews: PublicReview[] = [];

  if (supabase) {
    const [statsResult, reviewsResult] = await Promise.all([
      supabase.rpc("get_public_store_stats"),
      supabase.from("customer_reviews").select("id,reviewer_display_name,rating,review_text,created_at")
        .eq("status", "approved").order("created_at", { ascending: false }).limit(12),
    ]);
    if (!statsResult.error && statsResult.data) stats = statsResult.data as PublicStats;
    if (!reviewsResult.error && reviewsResult.data) reviews = reviewsResult.data as PublicReview[];
  }

  return (
    <main className="reviews-page">
      <section className="container reviews-page-inner">
        <div className="reviews-page-topline">
          <div>
            <span className="reviews-eyebrow">CUSTOMER FEEDBACK / REAL ORDERS</span>
            <h1><span>Built trust</span>, one order at a time.</h1>
            <p>Feedback from customers with completed orders, published after moderation.</p>
          </div>
          <a href={SHOP_PRODUCTS_URL} className="underlined-link">Shop components ↗</a>
        </div>

        <div className="reviews-stats-grid" aria-label="Store review statistics">
          <article><span>COMPLETED ORDERS</span><strong>{stats.completedOrders.toLocaleString("en-BD")}</strong></article>
          <article><span>CUSTOMERS</span><strong>{stats.customers.toLocaleString("en-BD")}</strong></article>
          <article><span>PUBLISHED REVIEWS</span><strong>{stats.verifiedReviews.toLocaleString("en-BD")}</strong></article>
        </div>

        {reviews.length ? (
          <div className="reviews-published-grid">
            {reviews.map((review) => (
              <article className="reviews-published-card" key={review.id}>
                <div className="review-stars" aria-label={`Rating ${review.rating} out of 5`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                <p>{review.review_text || "Customer left a star rating."}</p>
                <div><strong>{review.reviewer_display_name || "Verified customer"}</strong><span>{new Date(review.created_at).toLocaleDateString("en-BD", { month: "short", year: "numeric", timeZone: "Asia/Dhaka" })}</span></div>
                <small>Verified delivered order</small>
              </article>
            ))}
          </div>
        ) : (
          <div className="reviews-empty-state">
            <strong>No published reviews yet</strong>
            <p>Completed customer feedback will appear here after moderation.</p>
          </div>
        )}

        <div className="reviews-page-links">
          <Link href="/shop/account">How to leave a verified review ↗</Link>
          <a href="https://www.facebook.com/KunduElectronicsBD" target="_blank" rel="noreferrer">Kundu Electronics on Facebook ↗</a>
        </div>
      </section>
    </main>
  );
}
