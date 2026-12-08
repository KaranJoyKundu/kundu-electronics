import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { syncDeliveredOrderToSalesLog } from "@/lib/orders/sales-log-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Daily reconciliation catches auto-delivered orders and retries temporary
 * webhook failures. The receiver is idempotent by invoice reference.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Order service unavailable" }, { status: 503 });

  const { data: autoDelivered, error: autoDeliverError } = await admin.rpc("auto_deliver_shipped_orders");
  if (autoDeliverError) {
    console.error("Sales Log reconciliation could not run auto-delivery.", autoDeliverError.code);
    return NextResponse.json({ error: "Auto-delivery reconciliation failed" }, { status: 503 });
  }

  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: orders, error } = await admin.from("orders")
    .select("id")
    .eq("fulfilment_status", "delivered")
    .gte("updated_at", cutoff)
    .order("updated_at", { ascending: false })
    .limit(26);

  if (error) {
    console.error("Sales Log reconciliation could not list delivered orders.", error.code);
    return NextResponse.json({ error: "Delivered orders could not be loaded" }, { status: 503 });
  }

  const selected = (orders ?? []).slice(0, 25);
  let syncedOrDuplicate = 0;
  let failed = 0;
  const failureCodes: string[] = [];

  // Small concurrent batches keep the daily job within its serverless time budget.
  for (let offset = 0; offset < selected.length; offset += 5) {
    const batch = selected.slice(offset, offset + 5);
    const results = await Promise.all(batch.map((order) => syncDeliveredOrderToSalesLog(order.id)));
    for (const result of results) {
      if (result.ok) syncedOrDuplicate++;
      else {
        failed++;
        if (failureCodes.length < 10) failureCodes.push(result.failureCode ?? "unknown");
      }
    }
  }

  return NextResponse.json({
    ok: failed === 0,
    autoDelivered: Number(autoDelivered ?? 0),
    scanned: selected.length,
    syncedOrDuplicate,
    failed,
    truncated: (orders?.length ?? 0) > selected.length,
    failureCodes,
  }, { headers: { "Cache-Control": "no-store" } });
}
