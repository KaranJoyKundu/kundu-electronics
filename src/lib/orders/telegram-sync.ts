import "server-only";

import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  buildTelegramOrderKeyboard,
  editTelegramMessage,
  editTelegramReplyMarkup,
  formatTelegramOrderMessage,
  sendTelegramMessage,
} from "@/lib/orders/telegram";

/**
 * Keep the single order notification in Telegram aligned with the database after
 * an admin-dashboard action. Telegram failures must never roll back an order.
 */
export async function syncTelegramOrderNotification(orderId: string): Promise<{ ok: boolean; failureCode?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const admin = createAdminSupabaseClient();
  if (!admin) return { ok: false, failureCode: "server-database-unavailable" };

  const markFailed = async (failureCode: string) => {
    await admin.from("order_telegram_notifications").upsert({
      order_id: orderId,
      status: "failed",
      failure_code: failureCode,
      updated_at: new Date().toISOString(),
    }, { onConflict: "order_id" });
    return { ok: false as const, failureCode };
  };
  if (!token || !chatId) return markFailed("telegram-not-configured");

  const [orderResult, itemsResult, paymentResult, notificationResult] = await Promise.all([
    admin.from("orders").select("order_number,customer_name,customer_phone,customer_email,delivery_address_line_1,delivery_area,delivery_city,delivery_zone_name_snapshot,payment_preference,subtotal_bdt,delivery_charge_bdt,total_bdt,order_status,stock_status,payment_status,fulfilment_status,created_at").eq("id", orderId).maybeSingle(),
    admin.from("order_items").select("sku_snapshot,product_name_snapshot,variant_name_snapshot,quantity,line_total_bdt").eq("order_id", orderId),
    admin.from("payment_submissions").select("id,method,sender_phone,transaction_reference,amount_bdt,status").eq("order_id", orderId).order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("order_telegram_notifications").select("telegram_message_id").eq("order_id", orderId).maybeSingle(),
  ]);

  if (orderResult.error || !orderResult.data || itemsResult.error || notificationResult.error) {
    return markFailed("order-snapshot-unavailable");
  }

  const order = orderResult.data;
  const siteOrigin = "https://kundu.tech";
  const adminUrl = new URL(`/admin/orders?order=${orderId}#order-details-${orderId}`, siteOrigin).toString();
  const keyboard = buildTelegramOrderKeyboard({
    id: orderId,
    orderStatus: order.order_status,
    stockStatus: order.stock_status,
    paymentStatus: order.payment_status,
    paymentPreference: order.payment_preference,
    fulfilmentStatus: order.fulfilment_status,
    paymentSubmissionId: paymentResult.data?.id ?? null,
    adminUrl,
    customerPhone: order.customer_phone,
    orderNumber: order.order_number,
  });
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
    createdAt: new Date(order.created_at).toLocaleString("en-BD", {
      dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
    }),
    items: (itemsResult.data ?? []).map((item) => ({
      name: item.product_name_snapshot,
      variant: item.variant_name_snapshot,
      sku: item.sku_snapshot,
      quantity: Number(item.quantity),
      lineTotalBdt: Number(item.line_total_bdt),
    })),
    adminUrl,
    statusNote: "Order status refreshed from the admin dashboard.",
    paymentReview: paymentResult.data ? {
      method: paymentResult.data.method,
      senderPhone: paymentResult.data.sender_phone,
      transactionReference: paymentResult.data.transaction_reference,
      amountBdt: Number(paymentResult.data.amount_bdt),
    } : null,
  });

  const previousMessageId = notificationResult.data?.telegram_message_id ?? null;
  let messageId = previousMessageId;
  if (messageId) {
    const edited = await editTelegramMessage(token, chatId, messageId, message, keyboard);
    if (!edited.ok) {
      // If the text edit is rejected (for example, the old message is no longer editable),
      // remove stale controls where possible before sending a current actionable replacement.
      await editTelegramReplyMarkup(token, chatId, messageId, { inline_keyboard: [] });
      messageId = null;
    }
  }

  if (!messageId) {
    const sent = await sendTelegramMessage(token, chatId, message, keyboard);
    if (!sent.ok || !sent.messageId) {
      return markFailed(sent.failureCode ?? "telegram-message-id-missing");
    }
    messageId = sent.messageId;
  }

  const now = new Date().toISOString();
  const { error: ledgerError } = await admin.from("order_telegram_notifications").upsert({
    order_id: orderId,
    status: "sent",
    sent_at: now,
    telegram_message_id: messageId,
    failure_code: null,
    updated_at: now,
  }, { onConflict: "order_id" });
  if (ledgerError) return { ok: false, failureCode: "notification-ledger-update-failed" };
  return { ok: true };
}
