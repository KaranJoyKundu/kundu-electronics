import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { TelegramOrderRetry } from "@/components/admin/telegram-order-retry";
import { cancelOrder, confirmOrderStock, confirmCashOnDeliveryOrder, markCashOnDeliveryCollected, updateFulfilment } from "../actions";
import { formatPriceBdt } from "@/lib/format";
import { PendingSubmitButton } from "@/components/forms/pending-submit-button";

export const metadata: Metadata = { title: "Orders · Admin" };
export const maxDuration = 30;

function statusLabel(value: string) {
  return value === "pending_stock_confirmation" ? "Awaiting stock" : value.replaceAll("_", " ");
}

const nextFulfilmentStatus: Record<string, "processing" | "packed" | "shipped" | "delivered"> = {
  unfulfilled: "processing",
  processing: "packed",
  packed: "shipped",
  shipped: "delivered",
};

const orderResultMessages: Record<string, string> = {
  saved: "Order updated successfully. The customer tracker is refreshed and Telegram is being updated.",
  "saved-telegram-sync-warning": "The order was saved, but Telegram could not be refreshed. Check the Telegram configuration and retry the notification.",
  "confirmation-not-ready": "This COD order has already changed or is not eligible for confirmation. The latest order state is shown below.",

  invalid: "The order update was not valid. Check the required fields and try again.",
  "invalid-transition": "This order has moved on or the requested step is out of sequence. Refresh the page; only the next delivery step can be applied.",
  "fulfilment-not-ready": "This order cannot enter delivery yet. Confirm stock and payment or accept the COD order first.",
  "action-failed": "The update could not be saved. The order was not marked as changed; refresh and check its current state.",
};

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ result?: string; order?: string }> }) {
  const [{ result, order: selectedOrderId }, supabase] = await Promise.all([searchParams, createServerSupabaseClient()]);
  const admin = createAdminSupabaseClient();
  if (!supabase || !admin) return <section className="simple-page"><h1>Orders</h1><p>Order services are temporarily unavailable. Check the server database configuration.</p></section>;

  const [ordersResult, itemsResult, notificationsResult] = await Promise.all([
    supabase.from("orders").select("id,order_number,customer_name,customer_phone,delivery_zone_name_snapshot,delivery_address_line_1,delivery_area,delivery_city,payment_preference,subtotal_bdt,delivery_charge_bdt,total_bdt,order_status,stock_status,payment_status,fulfilment_status,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("order_items").select("id,order_id,sku_snapshot,product_name_snapshot,variant_name_snapshot,unit_price_bdt,quantity,line_total_bdt").order("created_at"),
    admin.from("order_telegram_notifications").select("order_id,status,failure_code,sent_at,updated_at").order("updated_at", { ascending: false }),
  ]);
  if (ordersResult.error || itemsResult.error || notificationsResult.error) return <section className="simple-page"><h1>Orders</h1><p>Order data is unavailable. Verify the order notification migration and administrator permissions.</p></section>;

  const orders = ordersResult.data ?? [];
  const notificationByOrder = new Map<string, NonNullable<typeof notificationsResult.data>[number]>();
  for (const notification of notificationsResult.data ?? []) if (!notificationByOrder.has(notification.order_id)) notificationByOrder.set(notification.order_id, notification);
  const groupedItems = new Map<string, NonNullable<typeof itemsResult.data>>();
  for (const item of itemsResult.data ?? []) groupedItems.set(item.order_id, [...(groupedItems.get(item.order_id) ?? []), item]);

  return <section className="admin-page">
    <div className="admin-page-heading">
      <div><span className="section-kicker">STORE OPERATIONS</span><h1>Orders</h1><p>Review each order, confirm stock and payment, then update fulfilment. All decisions remain in the order audit history.</p></div>
      <span className="admin-page-count">{orders.length} recent orders</span>
    </div>
    {result ? <p className={result === "saved" ? "admin-result-success" : "admin-result-error"} role={result === "saved" ? "status" : "alert"}>{orderResultMessages[result] ?? "The order action could not be completed. Refresh and check its current state."}</p> : null}
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Order status</th><th>Payment</th><th>Fulfilment</th><th className="admin-number-cell">Total</th><th>Details</th></tr></thead>
        {orders.length === 0 ? <tbody><tr><td colSpan={7}>No orders have been placed yet.</td></tr></tbody> : orders.map((order) => {
          const items = groupedItems.get(order.id) ?? [];
          const notification = notificationByOrder.get(order.id);
          return <tbody key={order.id} id={`order-${order.id}`} className="admin-order-group">
            <tr>
              <td><strong>{order.order_number}</strong><small>{new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" })}</small></td>
              <td><strong>{order.customer_name}</strong><small>{order.customer_phone}</small></td>
              <td><span className={`admin-status-pill admin-status-${order.order_status}`}>{statusLabel(order.order_status)}</span><small>Stock: {statusLabel(order.stock_status)}</small></td>
              <td><span className={`admin-status-pill admin-status-${order.payment_status}`}>{statusLabel(order.payment_status)}</span><small>{order.payment_preference === "cash_on_delivery" ? "Cash on delivery" : order.payment_preference === "online_payment" ? "Online payment" : "Legacy order"}</small></td>
              <td>{statusLabel(order.fulfilment_status)}</td>
              <td className="admin-number-cell"><strong>{formatPriceBdt(Number(order.total_bdt))}</strong></td>
              <td><a className="admin-table-action" href={`#order-details-${order.id}`}>Manage ↓</a></td>
            </tr>
            <tr className="admin-detail-row"><td colSpan={7}>
              <details className="admin-row-details" id={`order-details-${order.id}`} open={selectedOrderId === order.id}>
                <summary>Items, delivery and order controls</summary>
                <div className="admin-detail-grid">
                  <section className="admin-detail-panel">
                    <h3>Delivery details</h3>
                    <p><strong>{order.customer_name}</strong><br />{order.customer_phone}<br />{order.delivery_address_line_1}{order.delivery_area ? `, ${order.delivery_area}` : ""}, {order.delivery_city}</p>
                    <p>{order.delivery_zone_name_snapshot}</p>
                    <div className="admin-detail-totals"><span>Subtotal</span><strong>{formatPriceBdt(Number(order.subtotal_bdt))}</strong><span>Delivery</span><strong>{formatPriceBdt(Number(order.delivery_charge_bdt))}</strong><span>Order total</span><strong>{formatPriceBdt(Number(order.total_bdt))}</strong></div>
                  </section>
                  <section className="admin-detail-panel">
                    <h3>Order items ({items.length})</h3>
                    {items.length ? <ul className="admin-item-list">{items.map((item) => <li key={item.id}><span>{item.product_name_snapshot}{item.variant_name_snapshot ? ` — ${item.variant_name_snapshot}` : ""} × {item.quantity}<small>{item.sku_snapshot || "No SKU"} · {formatPriceBdt(Number(item.unit_price_bdt))} each</small></span><strong>{formatPriceBdt(Number(item.line_total_bdt))}</strong></li>)}</ul> : <p>No item records found for this order.</p>}
                  </section>
                  <section className="admin-detail-panel">
                    <h3>Telegram notification</h3>
                    <TelegramOrderRetry orderId={order.id} status={notification?.status === "sent" ? "sent" : notification?.status === "sending" ? "sending" : notification?.status === "failed" ? "failed" : "not_attempted"} failureCode={notification?.failure_code} />
                    {notification?.sent_at ? <small className="admin-muted">Delivered {new Date(notification.sent_at).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" })}</small> : null}
                  </section>
                </div>
                <div className="admin-order-actions admin-order-actions-clean">
                  {order.order_status === "awaiting_payment" && order.payment_preference === "cash_on_delivery" && order.payment_status === "not_submitted" && ["reserved", "confirmed_untracked"].includes(order.stock_status) ? <form action={confirmCashOnDeliveryOrder} className="admin-action-form"><input type="hidden" name="orderId" value={order.id} /><PendingSubmitButton className="button button-small" pendingLabel="Confirming order…">Confirm COD order</PendingSubmitButton></form> : null}
                  {order.order_status === "pending_stock_confirmation" ? <form action={confirmOrderStock} className="admin-action-form"><input type="hidden" name="orderId" value={order.id} /><label>Stock drop note<input name="note" required minLength={3} maxLength={500} placeholder="Confirm actual stock received" /></label><div className="admin-action-buttons"><PendingSubmitButton name="available" value="yes" className="button button-small" pendingLabel="Saving stock…">Stock arrived · enable payment</PendingSubmitButton><PendingSubmitButton name="available" value="no" className="button button-small button-secondary" pendingLabel="Updating order…">Cannot fulfil / cancel</PendingSubmitButton></div></form> : null}
                  {order.order_status !== "cancelled" && order.order_status !== "confirmed" ? <form action={cancelOrder} className="admin-action-form"><input type="hidden" name="orderId" value={order.id} /><label>Cancellation reason<input name="reason" required minLength={3} maxLength={500} /></label><PendingSubmitButton className="button button-small button-secondary" pendingLabel="Cancelling…">Cancel order</PendingSubmitButton></form> : null}
                  {order.order_status === "confirmed" && (order.payment_status === "verified" || (order.payment_preference === "cash_on_delivery" && order.payment_status === "not_submitted")) && nextFulfilmentStatus[order.fulfilment_status] ? <form action={updateFulfilment} className="admin-action-form"><input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="status" value={nextFulfilmentStatus[order.fulfilment_status]} /><p className="admin-action-guidance">Current step: <strong>{statusLabel(order.fulfilment_status)}</strong>. The next step is <strong>{statusLabel(nextFulfilmentStatus[order.fulfilment_status])}</strong>.</p><label>Note (optional)<input name="note" maxLength={500} placeholder="Optional delivery note" /></label><PendingSubmitButton className="button button-small" pendingLabel="Updating delivery…">Mark {statusLabel(nextFulfilmentStatus[order.fulfilment_status])}</PendingSubmitButton></form> : null}
                  {order.order_status === "confirmed" && order.payment_preference === "cash_on_delivery" && order.fulfilment_status === "delivered" && order.payment_status === "not_submitted" ? <form action={markCashOnDeliveryCollected} className="admin-action-form"><input type="hidden" name="orderId" value={order.id} /><PendingSubmitButton className="button button-small" pendingLabel="Recording payment…">Mark COD collected</PendingSubmitButton></form> : null}
                </div>
              </details>
            </td></tr>
          </tbody>;
        })}
      </table>
    </div>
  </section>;
}
