import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type PublicReview = { id: string; reviewer_display_name: string | null; rating: number; review_text: string | null; created_at: string };

export async function HomeReviews() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data, error } = await supabase.from("customer_reviews")
    .select("id,reviewer_display_name,rating,review_text,created_at")
    .eq("status", "approved").order("created_at", { ascending: false }).limit(6);

  // Keep the reviews section discoverable, but never manufacture empty-state copy or testimonials.
  const reviews = (error ? [] : data ?? []) as PublicReview[];

  return <section className="container customer-reviews-section" id="customer-reviews">
    <div className="section-heading customer-reviews-heading">
      <div><h2>Customer reviews</h2></div>
      <Link href="/reviews" className="underlined-link">Leave a verified review ↗</Link>
    </div>
    {reviews.length > 0 && <div className="customer-review-grid">{reviews.map((review) => <article className="customer-review-card" key={review.id}>
      <div className="review-stars" aria-label={`Rating ${review.rating} out of 5`}>{ "★".repeat(review.rating) }{ "☆".repeat(5 - review.rating) }</div>
      {review.review_text ? <p className="customer-review-text">{review.review_text}</p> : <p className="customer-review-text review-empty-text">Customer left a star rating.</p>}
      <div className="customer-review-meta"><strong>{review.reviewer_display_name || "Verified customer"}</strong><span>{new Date(review.created_at).toLocaleDateString("en-BD", { month: "short", year: "numeric" })}</span></div>
      <span className="review-verified-label">Verified delivered order</span>
    </article>)}</div>}
  </section>;
}
