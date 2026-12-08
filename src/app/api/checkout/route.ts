import { after, NextResponse, type NextRequest } from "next/server";
import { createCheckoutCredentials, parseHmacSecret, isUuid } from "@/lib/checkout/security";
import { parseCheckoutBody } from "@/lib/checkout/validation";
import { consumeRequestRateLimit, isAllowedMutationOrigin, jsonError, readJsonBody } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildTelegramOrderKeyboard, formatTelegramOrderMessage, sendTelegramMessage } from "@/lib/orders/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function notifyTelegramOrder(admin: NonNullable<ReturnType<typeof createAdminSupabaseClient>>, orderId: string, siteOrigin: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  // A unique order ledger entry makes checkout retries idempotent for notifications.
  const { data: inserted, error: ledgerError } = await admin
    .from("order_telegram_notifications")
    .insert({ order_id: orderId, status: "sending" })
    .select("id")
    .maybeSingle();

  let notificationId = inserted?.id as string | undefined;
  if (!notificationId && ledgerError) {
    // Permit retry after a prior failed delivery, but only one concurrent retry can claim it.
    const { data: retryClaim } = await admin
      .from("order_telegram_notifications")
      .update({ status: "sending", failure_code: null, updated_at: new Date().toISOString() })
      .eq("order_id", orderId)
      .eq("status", "failed")
      .select("id")
      .maybeSingle();
    notificationId = retryClaim?.id as string | undefined;
  }
  if (!notificationId) {
    // Ledger missing (migration not applied) or already sending/sent. Do not risk duplicate alerts.
    if (ledgerError && ledgerError.code !== "23505") console.warn("Telegram order notification ledger unavailable.");
    return;
  }

  if (!token || !chatId) {
    const missing = !token && !chatId ? "missing-bot-token-and-chat-id" : !token ? "missing-bot-token" : "missing-chat-id";
    await admin.from("order_telegram_notifications").update({ status: "failed", failure_code: missing, updated_at: new Date().toISOString() }).eq("id", notificationId);
    console.warn("Telegram order notification is not configured:", missing);
    return;
  }

  const [orderResult, itemsResult, paymentResult] = await Promise.all([
    admin.from("orders").select("order_number,customer_name,customer_phone,customer_email,delivery_address_line_1,delivery_area,delivery_city,delivery_zone_name_snapshot,payment_preference,subtotal_bdt,delivery_charge_bdt,total_bdt,order_status,stock_status,payment_status,fulfilment_status,created_at").eq("id", orderId).maybeSingle(),
    admin.from("order_items").select("sku_snapshot,product_name_snapshot,variant_name_snapshot,quantity,line_total_bdt").eq("order_id", orderId),
    admin.from("payment_submissions").select("id").eq("order_id", orderId).eq("status", "pending_verification").order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (orderResult.error || !orderResult.data || itemsResult.error) {
    await admin.from("order_telegram_notifications").update({
      status: "failed", failure_code: "order-read-failed", updated_at: new Date().toISOString(),
    }).eq("id", notificationId);
    console.warn("Telegram order notification skipped: order snapshot unavailable.");
    return;
  }

  const order = orderResult.data;
  const siteUrl = siteOrigin;
  let adminUrl = "";
  try { adminUrl = new URL(`/admin/orders?order=${orderId}#order-details-${orderId}`, siteUrl).toString(); } catch { /* site origin is misconfigured */ }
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
  const delivered = result.ok && typeof result.messageId === "number" && result.messageId > 0;
  const updatedAt = new Date().toISOString();
  await admin.from("order_telegram_notifications").update({
    status: delivered ? "sent" : "failed",
    sent_at: delivered ? updatedAt : null,
    telegram_message_id: delivered ? result.messageId : null,
    failure_code: delivered ? null : result.failureCode ?? "telegram-message-id-missing",
    updated_at: updatedAt,
  }).eq("id", notificationId);
  if (!delivered) console.warn("Telegram order notification delivery failed:", result.failureCode ?? "telegram-message-id-missing");
}

export async function POST(request: NextRequest) {
  if (!isAllowedMutationOrigin(request)) return jsonError(403, "Request origin is not allowed.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return jsonError(415, "Expected a JSON request.");

  const limited = await consumeRequestRateLimit(request, "checkout-create", 600, 10);
  if (limited === "limited") return jsonError(429, "Too many checkout attempts. Please try again later.");
  if (limited === "unavailable") return jsonError(503, "Checkout is temporarily unavailable.");

  const parsed = parseCheckoutBody(await readJsonBody(request));
  if (!parsed) return jsonError(400, "Checkout details are incomplete or invalid.");
  const secret = parseHmacSecret(process.env.APP_HMAC_SECRET);
  const admin = createAdminSupabaseClient();
  if (!secret || !admin) return jsonError(503, "Checkout has not been configured yet.");

  const credentials = createCheckoutCredentials(secret, parsed.idempotencyKey, parsed.payload);
  let customerUserId: string | null = null;
  const userClient = await createServerSupabaseClient();
  if (userClient) {
    const { data } = await userClient.auth.getUser();
    if (data.user && isUuid(data.user.id)) customerUserId = data.user.id;
  }

  const { data, error } = await admin.rpc("create_checkout_order_with_preference", {
    p_idempotency_key: parsed.idempotencyKey,
    p_request_fingerprint: credentials.fingerprint,
    p_order_access_token_hash: credentials.accessTokenHash,
    p_customer_details: parsed.payload.customer,
    p_items: parsed.payload.items,
    p_delivery_zone_id: parsed.payload.deliveryZoneId,
    p_customer_user_id: customerUserId,
    p_payment_preference: parsed.payload.paymentPreference,
  });

  if (error || !Array.isArray(data) || !data[0]) {
    // Map known database validation outcomes to useful, non-sensitive customer copy.
    // Do not expose raw SQL, identifiers, or implementation details.
    const databaseMessage = error?.message?.toLowerCase() ?? "";
    const customerMessage = databaseMessage.includes("not currently orderable")
      || databaseMessage.includes("no longer available")
      ? "An item in your cart is not enabled for online checkout yet. Its catalogue price or stock record may need reconciliation. Refresh your cart; if this continues, contact Kundu Electronics."
      : databaseMessage.includes("selling price")
      ? "An item in your cart does not have a confirmed selling price, so it cannot be checked out online. Please request its price from the shop."
      : databaseMessage.includes("inventory state")
      ? "An item in your cart has no configured stock record. Please contact the shop to confirm availability."
      : databaseMessage.includes("insufficient available stock")
      ? "The latest available quantity is lower than the quantity in your cart. Reduce the quantity or contact the shop to confirm stock."
      : databaseMessage.includes("product option")
      ? "The selected product option is no longer available. Refresh the cart and choose an available option."
      : "The order could not be placed. Please refresh your cart and confirm the delivery details before trying again.";
    return jsonError(422, customerMessage);
  }

  const order = data[0] as {
    order_id: string; order_number: string; order_status: string; stock_status: string;
    subtotal_bdt: number; delivery_charge_bdt: number; total_bdt: number;
  };
  if (!isUuid(order.order_id)) return jsonError(500, "The order could not be confirmed.");

  // Next's after() runs after the response, so Telegram latency/failure never blocks checkout.
  after(() => notifyTelegramOrder(admin, order.order_id, request.nextUrl.origin));

  const response = NextResponse.json({
    orderId: order.order_id,
    orderNumber: order.order_number,
    orderStatus: order.order_status,
    stockStatus: order.stock_status,
    subtotalBdt: order.subtotal_bdt,
    deliveryChargeBdt: order.delivery_charge_bdt,
    totalBdt: order.total_bdt,
    paymentPreference: parsed.payload.paymentPreference,
  }, { status: 201, headers: { "Cache-Control": "no-store" } });

  response.cookies.set(`ke_order_${order.order_id}`, credentials.accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/api/orders/${order.order_id}`,
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
