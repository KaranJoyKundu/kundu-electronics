import Link from "next/link";
import { CountUp } from "@/components/ui/count-up";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SHOP_PRODUCTS_URL } from "@/config/links";

type PublicReview = { id: string; reviewer_display_name: string | null; rating: number; review_text: string | null; created_at: string };
type PublicStats = { ordersPlaced: number; completedOrders: number; customers: number; verifiedReviews: number };

export async function HomeReviews() {
  const supabase = await createServerSupabaseClient();

  let reviews: PublicReview[] = [];
  let stats: PublicStats = { ordersPlaced: 0, completedOrders: 0, customers: 0, verifiedReviews: 0 };

  if (supabase) {
    const [statsResult, reviewsResult] = await Promise.all([
      supabase.rpc("get_public_store_stats"),
      supabase.from("customer_reviews").select("id,reviewer_display_name,rating,review_text,created_at")
        .eq("status", "approved").order("created_at", { ascending: false }).limit(6),
    ]);
    if (!statsResult.error && statsResult.data) stats = statsResult.data as PublicStats;
    if (!reviewsResult.error && reviewsResult.data) reviews = reviewsResult.data as PublicReview[];
  }

  return (
    <section className="reviews-page home-reviews-page" id="customer-reviews">
      <div className="container reviews-page-inner">
        <div className="reviews-page-topline">
          <div>
            <span className="reviews-eyebrow">CUSTOMER FEEDBACK / REAL ORDERS</span>
            <h2><span>Built trust</span>, one order at a time.</h2>
            <p>Feedback from customers with completed orders, published after moderation.</p>
          </div>
          <a href={SHOP_PRODUCTS_URL} className="underlined-link">Shop components ↗</a>
        </div>
        <div className="reviews-stats-grid home-business-stats" aria-label="Kundu Electronics first-year cumulative business statistics">
          <article><span>ORDERS PLACED · YEAR ONE</span><strong><CountUp value={stats.ordersPlaced} /></strong></article>
          <article><span>COMPLETED ORDERS · YEAR ONE</span><strong><CountUp value={stats.completedOrders} /></strong></article>
          <article><span>CUSTOMERS · YEAR ONE</span><strong><CountUp value={stats.customers} /></strong></article>
          <article><span>PUBLISHED REVIEWS · YEAR ONE</span><strong><CountUp value={stats.verifiedReviews} /></strong></article>
          <article><span>PROJECTS BUILT</span><strong>23</strong></article>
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
            <strong>Customer feedback, shared with care</strong>
            <p>Verified feedback is shown here when available. You can also visit our Facebook page to see the shop and share your experience.</p>
          </div>
        )}
        <div className="reviews-page-links">
          <Link href="/shop/account">How to leave a verified review ↗</Link>
          <a href="https://www.facebook.com/KunduElectronicsBD" target="_blank" rel="noreferrer">Kundu Electronics on Facebook ↗</a>
        </div>
      </div>
    </section>
  );
}
