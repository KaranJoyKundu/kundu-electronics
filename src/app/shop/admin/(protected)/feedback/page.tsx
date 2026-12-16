import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { updateCustomerFeedbackStatus } from "../actions";
import { PendingSubmitButton } from "@/components/forms/pending-submit-button";

export const metadata: Metadata = { title: "Customer feedback · Admin" };

const labels: Record<string, string> = {
  website: "Website",
  products: "Products",
  orders: "Orders",
  delivery: "Delivery",
  other: "Other",
};

export default async function AdminFeedbackPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [{ result }, supabase] = await Promise.all([searchParams, createServerSupabaseClient()]);
  if (!supabase) return <section className="simple-page"><h1>Customer feedback</h1><p>Connect Supabase to read the feedback inbox.</p></section>;

  const { data, error } = await supabase.from("customer_feedback")
    .select("id,customer_user_id,display_name,email,category,order_number,message,status,created_at,reviewed_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return <section className="admin-page"><h1>Customer feedback</h1><div className="notice-panel"><strong>The feedback inbox could not be loaded.</strong><p>Check the customer feedback migration and owner administrator permissions.</p></div></section>;

  const rows = data ?? [];
  const newCount = rows.filter((item) => item.status === "new").length;
  return <section className="admin-page">
    <div className="admin-page-heading">
      <div><span className="section-kicker">CUSTOMER VOICE</span><h1>Feedback inbox</h1><p>Suggestions sent through the public feedback page. Messages are private to the owner console.</p></div>
      <span className="admin-page-count">{newCount} new · {rows.length} total</span>
    </div>
    {result ? <p role="status" className={result === "saved" ? "admin-result-success" : "admin-result-error"}>{result === "saved" ? "Feedback status updated." : "The feedback status could not be saved. Refresh and try again."}</p> : null}
    <div className="admin-table-wrap"><table className="admin-table">
      <thead><tr><th>Received</th><th>From</th><th>Topic / order</th><th>Message</th><th>Status</th><th>Update</th></tr></thead>
      <tbody>{rows.length === 0 ? <tr><td colSpan={6}>No customer feedback has been submitted yet.</td></tr> : rows.map((item) => <tr key={item.id}>
        <td>{new Date(item.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</td>
        <td><strong>{item.display_name || (item.customer_user_id ? "Signed-in customer" : "Customer")}</strong><small>{item.email || "No reply email supplied"}</small></td>
        <td><span className="admin-method-tag">{labels[item.category] ?? item.category}</span><small>{item.order_number ? `Order ${item.order_number}` : "No order number"}</small></td>
        <td><div className="admin-feedback-message">{item.message}</div></td>
        <td><span className={`admin-status-pill ${item.status === "new" ? "admin-status-pending" : item.status === "closed" ? "admin-status-confirmed" : "admin-status-in_progress"}`}>{item.status.replaceAll("_", " ")}</span></td>
        <td><form action={updateCustomerFeedbackStatus} className="admin-feedback-status-form"><input type="hidden" name="feedbackId" value={item.id} /><select name="status" defaultValue={item.status} aria-label={`Status for feedback from ${item.display_name || "customer"}`}><option value="new">New</option><option value="in_progress">In progress</option><option value="closed">Closed</option></select><PendingSubmitButton className="button button-small" pendingLabel="Updating status…">Save</PendingSubmitButton></form></td>
      </tr>)}</tbody>
    </table></div>
  </section>;
}
