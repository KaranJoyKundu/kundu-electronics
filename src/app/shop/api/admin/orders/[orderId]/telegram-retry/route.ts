import { NextResponse, type NextRequest } from "next/server";
import { getStorePrincipal } from "@/lib/supabase/authz";
import { isAllowedMutationOrigin } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { buildTelegramOrderKeyboard, formatTelegramOrderMessage, sendTelegramMessage } from "@/lib/orders/telegram";
import { isUuid } from "@/lib/checkout/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  if (!isAllowedMutationOrigin(request)) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  const principal = await getStorePrincipal();
  if (!principal) {
    return NextResponse.json({ error: "Staff access is required." }, { status: 403 });
  }

  const { orderId } = await params;
  if (!isUuid(orderId)) return NextResponse.json({ error: "Invalid order identifier." }, { status: 400 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: "Server database access is unavailable." }, { status: 503 });

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    const failureCode = !token && !chatId ? "missing-bot-token-and-chat-id" : !token ? "missing-bot-token" : "missing-chat-id";
    return NextResponse.json({ error: "Telegram is not configured for this deployment.", failureCode }, { status: 503 });
  }

  const [orderResult, itemsResult, paymentResult] = await Promise.all([
    admin.from("orders").select("order_number,customer_name,customer_phone,customer_email,delivery_address_line_1,delivery_area,delivery_city,delivery_zone_name_snapshot,payment_preference,subtotal_bdt,delivery_charge_bdt,total_bdt,order_status,stock_status,payment_status,fulfilment_status,created_at").eq("id", orderId).maybeSingle(),
    admin.from("order_items").select("sku_snapshot,product_name_snapshot,variant_name_snapshot,quantity,line_total_bdt").eq("order_id", orderId),
    admin.from("payment_submissions").select("id").eq("order_id", orderId).eq("status", "pending_verification").order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (orderResult.error || !orderResult.data || itemsResult.error) {
    return NextResponse.json({ error: "Order details could not be loaded for notification." }, { status: 404 });
  }

  const now = new Date();
  const staleBefore = new Date(now.getTime() - 5 * 60_000).toISOString();
  const { data: existing, error: lookupError } = await admin.from("order_telegram_notifications")
    .select("id,status,updated_at,telegram_message_id").eq("order_id", orderId).maybeSingle();
  if (lookupError) return NextResponse.json({ error: "Notification status could not be checked." }, { status: 503 });

  let notificationId: string | undefined;
  if (existing?.status === "sent") {
    return NextResponse.json({ ok: true, status: "sent", alreadySent: true });
  }
  if (existing?.status === "sending" && existing.updated_at > staleBefore) {
    return NextResponse.json({ error: "A Telegram notification is already being sent. Refresh the order in a moment.", status: "sending" }, { status: 409 });
  }
  if (existing?.status === "failed") {
    const { data } = await admin.from("order_telegram_notifications").update({
      status: "sending", failure_code: null, updated_at: now.toISOString(),
    }).eq("id", existing.id).eq("status", "failed").select("id").maybeSingle();
    notificationId = data?.id;
  } else if (existing?.status === "sending") {
    const { data } = await admin.from("order_telegram_notifications").update({
      failure_code: null, updated_at: now.toISOString(),
    }).eq("id", existing.id).eq("status", "sending").lt("updated_at", staleBefore).select("id").maybeSingle();
    notificationId = data?.id;
  } else if (!existing) {
    const { data, error } = await admin.from("order_telegram_notifications")
      .insert({ order_id: orderId, status: "sending" }).select("id").maybeSingle();
    if (error) return NextResponse.json({ error: "Notification could not be queued. Refresh and retry.", failureCode: error.code }, { status: 409 });
    notificationId = data?.id;
  }

  if (!notificationId) {
    return NextResponse.json({ error: "Another request claimed this notification. Refresh the order status.", status: "sending" }, { status: 409 });
  }

  const order = orderResult.data;
  const adminUrl = new URL(`/admin/orders?order=${orderId}#order-details-${orderId}`, request.nextUrl.origin).toString();
  const message = formatTelegramOrderMessage({
    orderNumber: order.order_number,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerEmail: order.customer_email,
    addressLine: order.delivery_address_line_1,
    area: order.delivery_area,
    city: order.delivery_city,
    deliveryZone: order.delivery_zone_name_snapshot,
    paymentPreference: order.payment_preference,
    orderStatus: order.order_status,
    stockStatus: order.stock_status,
    paymentStatus: order.payment_status,
    fulfilmentStatus: order.fulfilment_status,
    subtotalBdt: Number(order.subtotal_bdt),
    deliveryBdt: Number(order.delivery_charge_bdt),
    totalBdt: Number(order.total_bdt),
    createdAt: new Date(order.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }),
    items: (itemsResult.data ?? []).map((item) => ({
      name: item.product_name_snapshot,
      variant: item.variant_name_snapshot,
      sku: item.sku_snapshot,
      quantity: Number(item.quantity),
      lineTotalBdt: Number(item.line_total_bdt),
    })),
    adminUrl,
  });

  const result = await sendTelegramMessage(token, chatId, message, buildTelegramOrderKeyboard({
    id: orderId, orderStatus: order.order_status, stockStatus: order.stock_status,
    paymentStatus: order.payment_status, paymentPreference: order.payment_preference,
    fulfilmentStatus: order.fulfilment_status, paymentSubmissionId: paymentResult.data?.id ?? null,
    adminUrl,
    customerPhone: order.customer_phone,
    orderNumber: order.order_number,
  }));
  const updatedAt = new Date().toISOString();
  const delivered = result.ok && typeof result.messageId === "number" && result.messageId > 0;
  const { error: updateError } = await admin.from("order_telegram_notifications").update({
    status: delivered ? "sent" : "failed",
    sent_at: delivered ? updatedAt : null,
    telegram_message_id: delivered ? result.messageId : null,
    failure_code: delivered ? null : result.failureCode ?? "telegram-message-id-missing",
    updated_at: updatedAt,
  }).eq("id", notificationId);

  if (updateError) {
    console.error("Telegram notification ledger update failed after send.", updateError.code);
    return NextResponse.json({ error: result.ok ? "Telegram received the message, but its status could not be saved. Do not retry yet." : "Telegram delivery failed and its status could not be saved.", failureCode: "ledger-update-failed" }, { status: 503 });
  }
  if (!delivered) {
    return NextResponse.json({ error: "Telegram could not deliver this order notification.", failureCode: result.failureCode ?? "telegram-message-id-missing", failureDetail: result.failureDetail }, { status: 502 });
  }
  return NextResponse.json({ ok: true, status: "sent" }, { headers: { "Cache-Control": "no-store" } });
}
