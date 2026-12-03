import { NextRequest, NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatTelegramOrderMessage, sendTelegramMessage } from "@/lib/orders/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Temporary one-time probe. This file and its Vercel secret are removed after verification.
export async function GET(request: NextRequest) {
  const expected = process.env.TELEGRAM_PROBE_KEY;
  const provided = request.nextUrl.searchParams.get("key");
  if (!expected || !provided || provided.length !== expected.length || provided !== expected) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  if (request.nextUrl.searchParams.get("action") === "inspect") {
    const [webhookResponse, updatesResponse, meResponse] = await Promise.all([
      fetch(`https://api.telegram.org/bot${expected ? process.env.TELEGRAM_BOT_TOKEN?.trim() : ""}/getWebhookInfo`, { signal: AbortSignal.timeout(8_000) }),
      fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN?.trim()}/getUpdates?limit=100&timeout=0`, { signal: AbortSignal.timeout(8_000) }),
      fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN?.trim()}/getMe`, { signal: AbortSignal.timeout(8_000) }),
    ]);
    const [webhook, updates, me] = await Promise.all([
      webhookResponse.json() as Promise<{ ok?: boolean; result?: { url?: string; pending_update_count?: number } }>,
      updatesResponse.json() as Promise<{ ok?: boolean; description?: string; result?: Array<{ update_id?: number; message?: { chat?: { id?: number; type?: string; title?: string; username?: string; first_name?: string }; from?: { username?: string; is_bot?: boolean } } }> }>,
      meResponse.json() as Promise<{ ok?: boolean; result?: { username?: string; id?: number } }>,
    ]);
    return NextResponse.json({
      bot: me.ok ? { username: me.result?.username, id: me.result?.id } : null,
      webhook: webhook.ok ? { configured: Boolean(webhook.result?.url), pendingUpdates: webhook.result?.pending_update_count ?? 0 } : { error: "webhook-info-failed" },
      updates: updates.ok ? (updates.result ?? []).map((entry) => ({
        updateId: entry.update_id,
        chatId: entry.message?.chat?.id,
        chatType: entry.message?.chat?.type,
        chatTitle: entry.message?.chat?.title,
        chatUsername: entry.message?.chat?.username,
        chatFirstName: entry.message?.chat?.first_name,
        senderUsername: entry.message?.from?.username,
        senderIsBot: entry.message?.from?.is_bot ?? false,
      })) : { error: updates.description ?? "get-updates-failed" },
      currentChatIdMatchesBot: String(me.result?.id ?? "") === process.env.TELEGRAM_CHAT_ID?.trim(),
    }, { headers: { "Cache-Control": "no-store" } });
  }

  const orderId = request.nextUrl.searchParams.get("orderId");
  if (!orderId || !/^[0-9a-f-]{36}$/i.test(orderId)) {
    return NextResponse.json({ error: "Invalid order identifier." }, { status: 400 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    return NextResponse.json({ error: "Telegram credentials are missing.", failureCode: !token && !chatId ? "missing-bot-token-and-chat-id" : !token ? "missing-bot-token" : "missing-chat-id" }, { status: 503 });
  }

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Database unavailable." }, { status: 503 });

  const { data: claim } = await admin.from("order_telegram_notifications")
    .update({ status: "sending", failure_code: null, updated_at: new Date().toISOString() })
    .eq("order_id", orderId).eq("status", "failed").select("id").maybeSingle();
  if (!claim?.id) return NextResponse.json({ error: "Order notification was not in failed state; no message sent." }, { status: 409 });

  const [orderResult, itemsResult] = await Promise.all([
    admin.from("orders").select("order_number,customer_name,customer_phone,customer_email,delivery_address_line_1,delivery_area,delivery_city,delivery_zone_name_snapshot,payment_preference,subtotal_bdt,delivery_charge_bdt,total_bdt,order_status,stock_status,payment_status,created_at").eq("id", orderId).maybeSingle(),
    admin.from("order_items").select("sku_snapshot,product_name_snapshot,variant_name_snapshot,quantity,line_total_bdt").eq("order_id", orderId),
  ]);

  if (orderResult.error || !orderResult.data || itemsResult.error) {
    await admin.from("order_telegram_notifications").update({ status: "failed", failure_code: "order-read-failed", updated_at: new Date().toISOString() }).eq("id", claim.id);
    return NextResponse.json({ error: "Order data unavailable." }, { status: 503 });
  }

  const order = orderResult.data;
  const adminUrl = new URL("/admin/orders", request.nextUrl.origin).toString() + `#order-${orderId}`;
  const message = formatTelegramOrderMessage({
    orderNumber: order.order_number, customerName: order.customer_name, customerPhone: order.customer_phone,
    customerEmail: order.customer_email, addressLine: order.delivery_address_line_1, area: order.delivery_area,
    city: order.delivery_city, deliveryZone: order.delivery_zone_name_snapshot, paymentPreference: order.payment_preference,
    orderStatus: order.order_status, stockStatus: order.stock_status, paymentStatus: order.payment_status,
    subtotalBdt: Number(order.subtotal_bdt), deliveryBdt: Number(order.delivery_charge_bdt), totalBdt: Number(order.total_bdt),
    createdAt: new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }),
    items: (itemsResult.data ?? []).map((item) => ({
      name: item.product_name_snapshot, variant: item.variant_name_snapshot, sku: item.sku_snapshot,
      quantity: Number(item.quantity), lineTotalBdt: Number(item.line_total_bdt),
    })),
    adminUrl,
  });

  const result = await sendTelegramMessage(token, chatId, message);
  const updatedAt = new Date().toISOString();
  await admin.from("order_telegram_notifications").update({
    status: result.ok ? "sent" : "failed", sent_at: result.ok ? updatedAt : null,
    failure_code: result.failureCode ?? null, updated_at: updatedAt,
  }).eq("id", claim.id);

  return result.ok
    ? NextResponse.json({ ok: true, status: "sent" }, { headers: { "Cache-Control": "no-store" } })
    : NextResponse.json({ ok: false, status: "failed", failureCode: result.failureCode, failureDetail: result.failureDetail }, { status: 502 });
}
