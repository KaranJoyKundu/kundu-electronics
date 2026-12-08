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

  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  let scanned = 0;
  let appendedOrAlreadySynced = 0;
  let failed = 0;
  const failures: string[] = [];

  for (let offset = 0; offset < 5000; offset += 100) {
    const { data, error } = await admin.from("orders")
      .select("id")
      .eq("fulfilment_status", "delivered")
      .gte("updated_at", cutoff)
      .order("updated_at", { ascending: true })
      .range(offset, offset + 99);
    if (error) {
      console.error("Sales Log reconciliation could not list delivered orders.", error.code);
      return NextResponse.json({ error: "Delivered orders could not be loaded", scanned, failed }, { status: 503 });
    }
    if (!data?.length) break;

    for (const order of data) {
      scanned++;
      const result = await syncDeliveredOrderToSalesLog(order.id);
      if (result.ok) appendedOrAlreadySynced++;
      else {
        failed++;
        if (failures.length < 10) failures.push(result.failureCode ?? "unknown");
      }
    }
    if (data.length < 100) break;
  }

  return NextResponse.json({
    ok: failed === 0,
    autoDelivered: Number(autoDelivered ?? 0),
    scanned,
    syncedOrDuplicate: appendedOrAlreadySynced,
    failed,
    failureCodes: failures,
  }, { headers: { "Cache-Control": "no-store" } });
}
