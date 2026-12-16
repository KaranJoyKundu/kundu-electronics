import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { moderateCustomerReview } from "../actions";
import { PendingSubmitButton } from "@/components/forms/pending-submit-button";

export const metadata: Metadata = { title: "Reviews · Admin" };

type ReviewRow = {
  id: string;
  order_id: string;
  reviewer_display_name: string | null;
  rating: number;
  review_text: string | null;
  created_at: string;
};
type OrderRow = { id: string; order_number: string; customer_name: string };

export default async function AdminReviewsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [{ result }, supabase] = await Promise.all([searchParams, createServerSupabaseClient()]);
  if (!supabase) return <section className="simple-page"><h1>Reviews</h1><p>Connect Supabase to moderate reviews.</p></section>;

  const { data, error } = await supabase.from("customer_reviews")
    .select("id,order_id,reviewer_display_name,rating,review_text,created_at")
    .eq("status", "pending").order("created_at", { ascending: false }).limit(100);
  if (error) return <section className="simple-page"><h1>Reviews</h1><p>Review queue is unavailable. Check administrator permissions and the review migration.</p></section>;

  const reviews = (data ?? []) as ReviewRow[];
  const orderIds = reviews.map((review) => review.order_id);
  let orderRows: OrderRow[] = [];
  if (orderIds.length) {
    const ordersResult = await supabase.from("orders").select("id,order_number,customer_name").in("id", orderIds);
    if (ordersResult.error) return <section className="simple-page"><h1>Reviews</h1><p>Review order details are unavailable.</p></section>;
    orderRows = (ordersResult.data ?? []) as OrderRow[];
  }
  const orderMap = new Map(orderRows.map((order) => [order.id, order]));

  return <section className="admin-page">
    <div className="admin-page-heading"><div><span className="section-kicker">CUSTOMER REVIEWS</span><h1>Reviews</h1><p>Only reviews from delivered orders enter this queue. Approve the ones that are appropriate to publish.</p></div><span className="admin-page-count">{reviews.length} waiting</span></div>
    {result ? <p className={result === "saved" ? "admin-result-success" : "admin-result-error"} role="status">{result === "saved" ? "Review moderation saved." : "Review moderation failed. Refresh and try again."}</p> : null}
    <div className="admin-table-wrap"><table className="admin-table">
      <thead><tr><th>Date</th><th>Customer / order</th><th>Rating</th><th>Review</th><th>Moderation</th></tr></thead>
      <tbody>{reviews.length === 0 ? <tr><td colSpan={5}>No reviews are waiting for moderation.</td></tr> : reviews.map((review) => {
        const order = orderMap.get(review.order_id);
        return <tr key={review.id}>
          <td>{new Date(review.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</td>
          <td><strong>{review.reviewer_display_name || "Verified customer"}</strong><small>{order?.order_number ?? "Order record"}</small>{order?.customer_name ? <small>{order.customer_name}</small> : null}</td>
          <td><span className="admin-review-rating" aria-label={`${review.rating} out of 5`}>{ "★".repeat(review.rating) }{ "☆".repeat(5 - review.rating) }</span></td>
          <td><div className="admin-review-quote">{review.review_text || "Star rating only , no written comment."}</div></td>
          <td><form action={moderateCustomerReview} className="admin-action-buttons"><input type="hidden" name="reviewId" value={review.id} /><PendingSubmitButton className="button button-small" name="status" value="approved" pendingLabel="Saving review…">Approve</PendingSubmitButton><PendingSubmitButton className="button button-small button-secondary" name="status" value="rejected" pendingLabel="Saving review…">Reject</PendingSubmitButton></form></td>
        </tr>;
      })}</tbody>
    </table></div>
  </section>;
}
