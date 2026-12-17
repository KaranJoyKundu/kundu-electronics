import type { Metadata } from "next";
import Link from "next/link";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getStorePrincipal } from "@/lib/supabase/authz";
import { formatPriceBdt } from "@/lib/format";

export const metadata: Metadata = { title: "Admin dashboard" };

export default async function AdminDashboardPage() {
  const [supabase, principal] = await Promise.all([
    createServerSupabaseClient(),
    getStorePrincipal(),
  ]);

  if (!supabase || !principal) {
    return <section className="simple-page"><h1>Database not configured</h1><p>Connect Supabase and apply the reviewed migrations to enable store administration.</p></section>;
  }

  const [products, orders, stockQueue, paymentQueue, activeOrders, completedOrders, feedbackQueue, recent] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }).neq("order_status", "cancelled"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("order_status", "pending_stock_confirmation"),
    supabase.from("payment_submissions").select("id", { count: "exact", head: true }).eq("status", "pending_verification"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("order_status", "confirmed"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("order_status", "confirmed").eq("fulfilment_status", "delivered"),
    principal.role === "admin" ? supabase.from("customer_feedback").select("id", { count: "exact", head: true }).eq("status", "new") : Promise.resolve({count:0,error:null}),
    supabase.from("orders").select("id,order_number,customer_name,total_bdt,order_status,payment_status,fulfilment_status,created_at")
      .order("created_at", { ascending: false }).limit(8),
  ]);

  const error = products.error ?? orders.error ?? stockQueue.error ?? paymentQueue.error ?? activeOrders.error ?? completedOrders.error ?? feedbackQueue.error ?? recent.error;
  if (error) {
    return <section className="simple-page">
      <span className="section-kicker">OWNER DASHBOARD</span>
      <h1>Store data is not ready</h1>
      <p>Apply the reviewed Supabase migrations and verify the owner administrator profile. Dashboard values are never fabricated.</p>
    </section>;
  }

  return <section className="admin-page">
    <div className="admin-page-heading">
      <div><span className="section-kicker">OWNER CONTROL CENTER</span><h1>Store overview</h1>
        <p>Live operational data from Supabase. Signed in as {principal.email ?? "the store owner"}.</p>
      </div>
    </div>
    <div className="support-cards admin-metrics">
      <article><strong>Products</strong><span>{products.count ?? 0}</span><Link href="/shop/admin/products">Manage catalogue →</Link></article>
      <article><strong>Orders placed</strong><span>{orders.count ?? 0}</span><Link href="/shop/admin/orders">Open orders →</Link></article>
      <article><strong>Stock confirmations</strong><span>{stockQueue.count ?? 0}</span><Link href="/shop/admin/orders">Review stock queue →</Link></article>
      <article><strong>Payments to verify</strong><span>{paymentQueue.count ?? 0}</span><Link href="/shop/admin/payments">Verify payments →</Link></article>
      <article><strong>Confirmed orders</strong><span>{activeOrders.count ?? 0}</span><Link href="/shop/admin/orders">Manage delivery →</Link></article>\n      <article><strong>Completed orders</strong><span>{completedOrders.count ?? 0}</span><Link href="/shop/admin/orders">View completed →</Link></article>
      {principal.role === "admin" ? <article><strong>New feedback</strong><span>{feedbackQueue.count ?? 0}</span><Link href="/shop/admin/feedback">Open feedback inbox →</Link></article> : null}
    </div>
    <div className="admin-settings-grid">
      <article className="admin-editor"><h2>Order operations</h2><p>Confirm real stock, accept COD orders, review transfer receipts, move fulfilment through each stage, and record COD collection.</p><Link className="button button-small" href="/shop/admin/orders">Open order controls</Link></article>
      <article className="admin-editor"><h2>Catalogue and inventory</h2><p>Update products, prices, categories, images, stock tracking, and audited quantity adjustments.</p><div className="admin-inline-form"><Link href="/shop/admin/products">Products</Link><Link href="/shop/admin/inventory">Inventory</Link><Link href="/shop/admin/categories">Categories</Link></div></article>
      <article className="admin-editor"><h2>Owner settings</h2><p>Manage checkout availability, bKash/Nagad receiving details, delivery zones, and Telegram connectivity.</p><Link className="button button-small" href="/shop/admin/settings">Open settings</Link></article>
      <article className="admin-editor"><h2>Customer reviews</h2><p>Moderate pending reviews before they appear publicly.</p><Link className="button button-small" href="/shop/admin/reviews">Review queue</Link></article>
      {principal.role === "admin" ? <article className="admin-editor"><h2>Customer feedback</h2><p>Read website suggestions, product ideas and order-related feedback privately.</p><Link className="button button-small" href="/shop/admin/feedback">Open feedback inbox</Link></article> : null}
    </div>
    <div className="admin-page-heading"><div><h2>Recent orders</h2><p>Latest customer activity, newest first.</p></div><Link href="/shop/admin/orders">View all orders →</Link></div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Order status</th><th>Payment</th><th>Fulfilment</th></tr></thead><tbody>
      {(recent.data ?? []).length === 0 ? <tr><td colSpan={6}>No customer orders yet.</td></tr> : (recent.data ?? []).map((order) => <tr key={order.id}>
        <td><Link href={`/shop/admin/orders#order-${order.id}`}>{order.order_number}</Link><small>{new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</small></td>
        <td>{order.customer_name}</td><td>{formatPriceBdt(Number(order.total_bdt))}</td>
        <td>{order.order_status.replaceAll("_", " ")}</td><td>{order.payment_status.replaceAll("_", " ")}</td><td>{order.fulfilment_status.replaceAll("_", " ")}</td>
      </tr>)}
    </tbody></table></div>
    <p className="admin-footnote">Owner-only console. Stock, payment, and fulfilment actions are validated against current order state and recorded in the existing event/audit history.</p>
  </section>;
}
