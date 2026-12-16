import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStorePrincipal } from "@/lib/supabase/authz";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyPayment } from "../actions";
import { formatPriceBdt } from "@/lib/format";
import { PendingSubmitButton } from "@/components/forms/pending-submit-button";

export const metadata: Metadata = { title: "Payment verification · Admin" };
export const maxDuration = 30;

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [{ result }, principal, supabase] = await Promise.all([searchParams, getStorePrincipal(), createServerSupabaseClient()]);
  if (!principal) redirect("/shop/admin/login");
  if (principal.role !== "admin") redirect("/shop/admin?reason=admin-only");
  if (!supabase) return <section className="simple-page"><h1>Payment verification</h1><p>Connect Supabase to view payment submissions.</p></section>;

  const { data, error } = await supabase.from("payment_submissions")
    .select("id,order_id,method,sender_phone,transaction_reference,amount_bdt,status,rejection_reason,submitted_at,verified_at")
    .order("submitted_at", { ascending: false }).limit(100);
  if (error) return <section className="simple-page"><h1>Payment verification</h1><p>Payment records are unavailable. Check administrator permissions and the payment migration.</p></section>;

  const rows = data ?? [];
  const pending = rows.filter((payment) => payment.status === "pending_verification");
  const previous = rows.filter((payment) => payment.status !== "pending_verification");
  return <section className="admin-page">
    <div className="admin-page-heading"><div><span className="section-kicker">ADMIN ONLY</span><h1>Payment verification</h1><p>Verify each transaction against the receiving wallet before approving it. A submitted transaction ID is not proof of payment.</p></div><span className="admin-page-count">{pending.length} awaiting review</span></div>
    {result ? <p className={result === "saved" ? "admin-result-success" : "admin-result-error"} role={result === "saved" ? "status" : "alert"}>{result === "saved" ? "Payment decision recorded. The Telegram order notification is being updated." : result === "saved-telegram-sync-warning" ? "The payment decision was saved, but Telegram could not be refreshed. Open the order in Admin → Orders to retry its notification." : result === "payment-state-changed" ? "This payment submission has already been processed. Refresh to see its current state." : "The payment decision failed. Only pending submissions can be reviewed."}</p> : null}
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead><tr><th>Submitted</th><th>Order</th><th>Method</th><th>Sender</th><th>Transaction ID</th><th className="admin-number-cell">Amount</th><th>Review</th></tr></thead>
        <tbody>
          {pending.length === 0 ? <tr><td colSpan={7}>No payments are waiting for verification.</td></tr> : pending.map((payment) => <tr key={payment.id}>
            <td>{new Date(payment.submitted_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</td>
            <td><code>{payment.order_id.slice(0, 8).toUpperCase()}</code></td>
            <td><span className="admin-method-tag">{payment.method.toUpperCase()}</span></td>
            <td>{payment.sender_phone}</td>
            <td><code>{payment.transaction_reference}</code></td>
            <td className="admin-number-cell"><strong>{formatPriceBdt(Number(payment.amount_bdt))}</strong></td>
            <td><details className="admin-row-details"><summary>Verify / reject</summary><div className="admin-review-actions">
              <form action={verifyPayment} className="admin-action-form"><input type="hidden" name="submissionId" value={payment.id} /><label>Internal verification note<input name="note" maxLength={500} placeholder="Checked in the bKash/Nagad receiving wallet" /></label><PendingSubmitButton name="result" value="verified" className="button button-small" pendingLabel="Verifying payment…">Verify payment</PendingSubmitButton></form>
              <form action={verifyPayment} className="admin-action-form"><input type="hidden" name="submissionId" value={payment.id} /><input type="hidden" name="result" value="rejected" /><label>Rejection reason<input name="rejectionReason" required minLength={3} maxLength={500} /></label><PendingSubmitButton className="button button-small button-secondary" pendingLabel="Rejecting payment…">Reject submission</PendingSubmitButton></form>
            </div></details></td>
          </tr>)}
        </tbody>
      </table>
    </div>
    <details className="admin-history admin-history-table"><summary>Previous submissions ({previous.length})</summary>
      <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Submitted</th><th>Order</th><th>Method</th><th>Reference</th><th>Amount</th><th>Status</th><th>Note</th></tr></thead><tbody>
        {previous.length === 0 ? <tr><td colSpan={7}>No completed payment decisions yet.</td></tr> : previous.map((payment) => <tr key={payment.id}><td>{new Date(payment.submitted_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</td><td><code>{payment.order_id.slice(0, 8).toUpperCase()}</code></td><td>{payment.method.toUpperCase()}</td><td><code>{payment.transaction_reference}</code></td><td>{formatPriceBdt(Number(payment.amount_bdt))}</td><td><span className="admin-status-pill">{payment.status.replaceAll("_", " ")}</span></td><td>{payment.rejection_reason || ","}</td></tr>)}
      </tbody></table></div>
    </details>
  </section>;
}
