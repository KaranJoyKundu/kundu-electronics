import "server-only";

import { createHmac } from "node:crypto";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

type SalesLogRow = [
  string, string, string, number, number, string, string, string, string,
];

/**
 * Append a delivered order to the Sales Log through a signed Apps Script endpoint.
 * Failure is isolated from fulfilment: delivery remains saved and can be retried by
 * marking the already-delivered order again from the admin workflow.
 */
export async function syncDeliveredOrderToSalesLog(orderId: string): Promise<{ ok: boolean; failureCode?: string }> {
  const endpoint = process.env.GOOGLE_SHEETS_SALES_LOG_WEBHOOK_URL?.trim();
  const secret = process.env.GOOGLE_SHEETS_SALES_LOG_WEBHOOK_SECRET?.trim();
  const admin = createAdminSupabaseClient();

  if (!endpoint || !secret) return { ok: false, failureCode: "sales-log-not-configured" };
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec(?:\?.*)?$/.test(endpoint)) {
    return { ok: false, failureCode: "sales-log-endpoint-invalid" };
  }
  if (secret.length < 32) return { ok: false, failureCode: "sales-log-secret-too-short" };
  if (!admin) return { ok: false, failureCode: "server-database-unavailable" };

  const [orderResult, itemsResult, paymentResult] = await Promise.all([
    admin.from("orders")
      .select("order_number,customer_name,payment_preference,fulfilment_status")
      .eq("id", orderId).maybeSingle(),
    admin.from("order_items")
      .select("sku_snapshot,product_name_snapshot,variant_name_snapshot,unit_price_bdt,quantity,line_total_bdt")
      .eq("order_id", orderId),
    admin.from("payment_submissions")
      .select("method").eq("order_id", orderId).eq("status", "verified")
      .order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
  ]);

  if (orderResult.error || !orderResult.data || itemsResult.error || paymentResult.error) {
    return { ok: false, failureCode: "sales-log-order-snapshot-unavailable" };
  }
  const order = orderResult.data;
  if (order.fulfilment_status !== "delivered") {
    return { ok: false, failureCode: "order-not-delivered" };
  }
  if (!itemsResult.data?.length) return { ok: false, failureCode: "sales-log-order-has-no-items" };

  const deliveredAt = new Date().toISOString();
  const rows: SalesLogRow[] = itemsResult.data.map((item) => {
    const variant = item.variant_name_snapshot?.trim();
    const sku = item.sku_snapshot?.trim();
    const product = [item.product_name_snapshot, variant && variant !== "Default" ? variant : null]
      .filter(Boolean).join(" — ");
    const productLabel = sku ? `${product} [${sku}]` : product;
    return [
      deliveredAt,
      String(order.order_number),
      productLabel,
      Number(item.quantity),
      Number(item.unit_price_bdt), // Snapshot selling unit price, not supplier cost.
      "", // Cost override intentionally remains blank; supplier costs stay private.
      "", // No line-discount snapshot exists in the order item record.
      order.payment_preference === "cash_on_delivery" ? "Cash on Delivery" : String(paymentResult.data?.method ?? "Online"),
      String(order.customer_name ?? "Customer"),
    ];
  });

  const payload = {
    version: 1,
    event: "order.delivered",
    orderId,
    orderRef: String(order.order_number),
    deliveredAt,
    rows,
  };
  const serialized = JSON.stringify(payload);
  const signature = createHmac("sha256", secret).update(serialized, "utf8").digest("hex");

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ payload, signature }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) return { ok: false, failureCode: `sales-log-http-${response.status}` };
    const result: unknown = await response.json();
    if (!result || typeof result !== "object" || !("ok" in result) || result.ok !== true) {
      // Apps Script returns stable, non-sensitive error codes. Preserve only a
      // tightly allowlisted code so production logs can diagnose config failures
      // without ever logging response bodies, payloads, customer data, or secrets.
      let receiverError = "unknown";
      if (typeof result === "object" && result !== null && "error" in result) {
        const errorValue = (result as { error?: unknown }).error;
        if (typeof errorValue === "string") receiverError = errorValue;
      }
      const safeReceiverErrors = new Set([
        "empty-request", "invalid-envelope", "server-not-configured", "unauthorized",
        "invalid-payload", "sales-log-tab-not-found", "sales-log-headers-mismatch",
        "invalid-row", "invalid-row-values", "invalid-delivered-date", "internal-error",
      ]);
      return {
        ok: false,
        failureCode: safeReceiverErrors.has(receiverError)
          ? `sales-log-rejected-${receiverError}`
          : "sales-log-rejected",
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, failureCode: "sales-log-request-failed" };
  }
}
