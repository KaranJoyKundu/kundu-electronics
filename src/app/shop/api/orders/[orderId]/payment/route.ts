import { NextResponse, type NextRequest } from "next/server";
import { hashGuestOrderAccessToken, isUuid, parseHmacSecret } from "@/lib/checkout/security";
import { parsePaymentSubmissionBody } from "@/lib/checkout/validation";
import { consumeRequestRateLimit, isAllowedMutationOrigin, jsonError, readJsonBody } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { buildTelegramOrderKeyboard, editTelegramMessage, formatTelegramOrderMessage, sendTelegramMessage } from "@/lib/orders/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ orderId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  if (!isAllowedMutationOrigin(request)) return jsonError(403, "Request origin is not allowed.");
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return jsonError(415, "Expected a JSON request.");

  const { orderId } = await context.params;
  if (!isUuid(orderId)) return jsonError(404, "Order not found.");
  const token = request.cookies.get(`ke_order_${orderId}`)?.value;
  const secret = parseHmacSecret(process.env.APP_HMAC_SECRET);
  const admin = createAdminSupabaseClient();
  if (!token || !secret || !admin) return jsonError(404, "Order not found.");

  const limited = await consumeRequestRateLimit(request, "payment-submit", 600, 6);
  if (limited === "limited") return jsonError(429, "Too many payment submissions. Please try again later.");
  if (limited === "unavailable") return jsonError(503, "Payment submission is temporarily unavailable.");

  const payment = parsePaymentSubmissionBody(await readJsonBody(request, 8_192));
  if (!payment) return jsonError(400, "Payment submission details are incomplete or invalid.");
  const tokenHash = hashGuestOrderAccessToken(secret, token);

  const { data: order, error: orderError } = await admin.rpc("get_guest_order_summary", {
    p_order_id: orderId,
    p_order_access_token_hash: tokenHash,
  });
  if (orderError || !order || typeof order !== "object") return jsonError(404, "Order not found.");

  const summary = order as { orderStatus?: string; totalBdt?: number; paymentStatus?: string; paymentPreference?: string | null };
  if (summary.paymentPreference === "cash_on_delivery") return jsonError(409, "Cash on delivery orders cannot submit an online transfer.");
  if (summary.orderStatus !== "awaiting_payment" || !Number.isSafeInteger(summary.totalBdt) || (summary.totalBdt ?? 0) <= 0) {
    return jsonError(409, "This order is not ready to receive payment information.");
  }

  const { data: submissionId, error } = await admin.rpc("submit_manual_payment", {
    p_order_id: orderId,
    p_order_access_token_hash: tokenHash,
    p_idempotency_key: payment.idempotencyKey,
    p_method: payment.method,
    p_sender_phone: payment.senderPhone,
    p_transaction_reference: payment.transactionReference,
    p_amount_bdt: summary.totalBdt,
  });

  if (error || !isUuid(submissionId)) {
    return jsonError(422, "The payment reference could not be recorded. Check the order status and reference, then try again.");
  }

  // Keep payment details inside the existing order notification. Never create a second payment-only alert.
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const telegramChatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (telegramToken && telegramChatId) {
    const [orderResult, itemsResult, paymentResult, notificationResult] = await Promise.all([
      admin.from("orders").select("order_number,customer_name,customer_phone,customer_email,delivery_address_line_1,delivery_area,delivery_city,delivery_zone_name_snapshot,payment_preference,subtotal_bdt,delivery_charge_bdt,total_bdt,order_status,stock_status,payment_status,fulfilment_status,created_at").eq("id", orderId).maybeSingle(),
      admin.from("order_items").select("sku_snapshot,product_name_snapshot,variant_name_snapshot,quantity,line_total_bdt").eq("order_id", orderId),
      admin.from("payment_submissions").select("id,method,sender_phone,transaction_reference,amount_bdt").eq("id", submissionId).maybeSingle(),
      admin.from("order_telegram_notifications").select("telegram_message_id").eq("order_id", orderId).maybeSingle(),
    ]);
    if (orderResult.data && !orderResult.error && !itemsResult.error && paymentResult.data) {
      const current = orderResult.data;
      const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin;
      const adminUrl = new URL(`/admin/orders?order=${orderId}#order-details-${orderId}`, siteOrigin).toString();
      const message = formatTelegramOrderMessage({
        orderNumber: current.order_number,
        customerName: current.customer_name,
        customerPhone: current.customer_phone,
        customerEmail: current.customer_email,
        addressLine: current.delivery_address_line_1,
        area: current.delivery_area,
        city: current.delivery_city,
        deliveryZone: current.delivery_zone_name_snapshot,
        paymentPreference: current.payment_preference,
        orderStatus: current.order_status,
        stockStatus: current.stock_status,
        paymentStatus: current.payment_status,
        fulfilmentStatus: current.fulfilment_status,
        subtotalBdt: Number(current.subtotal_bdt),
        deliveryBdt: Number(current.delivery_charge_bdt),
        totalBdt: Number(current.total_bdt),
        createdAt: new Date(current.created_at).toLocaleString("en-BD", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka" }),
        items: (itemsResult.data ?? []).map((item) => ({
          name: item.product_name_snapshot,
          variant: item.variant_name_snapshot,
          sku: item.sku_snapshot,
          quantity: Number(item.quantity),
          lineTotalBdt: Number(item.line_total_bdt),
        })),
        adminUrl,
        statusNote: "Customer submitted a payment reference. Verify it in the receiving wallet before approval.",
        paymentReview: {
          method: paymentResult.data.method,
          senderPhone: paymentResult.data.sender_phone,
          transactionReference: paymentResult.data.transaction_reference,
          amountBdt: Number(paymentResult.data.amount_bdt),
        },
      });
      const keyboard = buildTelegramOrderKeyboard({
        id: orderId,
        orderStatus: current.order_status,
        stockStatus: current.stock_status,
        paymentStatus: current.payment_status,
        paymentPreference: current.payment_preference,
        fulfilmentStatus: current.fulfilment_status,
        paymentSubmissionId: paymentResult.data.id,
        adminUrl,
        customerPhone: current.customer_phone,
        orderNumber: current.order_number,
      });
      const existingMessageId = Number(notificationResult.data?.telegram_message_id ?? 0);
      let messageId = existingMessageId > 0 ? existingMessageId : null;
      let sentOrUpdated = false;
      if (messageId) {
        const edited = await editTelegramMessage(telegramToken, telegramChatId, messageId, message, keyboard);
        sentOrUpdated = edited.ok;
      } else {
        const sent = await sendTelegramMessage(telegramToken, telegramChatId, message, keyboard);
        sentOrUpdated = sent.ok && typeof sent.messageId === "number" && sent.messageId > 0;
        messageId = sentOrUpdated ? sent.messageId ?? null : null;
      }
      if (sentOrUpdated && messageId) {
        await admin.from("order_telegram_notifications").upsert({
          order_id: orderId, status: "sent", sent_at: new Date().toISOString(),
          telegram_message_id: messageId, failure_code: null, updated_at: new Date().toISOString(),
        }, { onConflict: "order_id" });
      } else {
        console.error("Payment reference was saved, but the consolidated Telegram order message could not be updated.", { orderId });
      }
    } else {
      console.error("Payment reference was saved, but the order notification snapshot could not be loaded.", { orderId });
    }
  }

  return NextResponse.json({
    paymentSubmissionId: submissionId,
    paymentStatus: "pending_verification",
    message: "Your payment details were submitted. Payment remains pending until the store verifies the transaction.",
  }, { headers: { "Cache-Control": "no-store" } });
}
