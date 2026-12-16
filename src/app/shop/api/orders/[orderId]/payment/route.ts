import { NextResponse, type NextRequest } from "next/server";
import { hashGuestOrderAccessToken, isUuid, parseHmacSecret } from "@/lib/checkout/security";
import { parsePaymentSubmissionBody } from "@/lib/checkout/validation";
import { consumeRequestRateLimit, isAllowedMutationOrigin, jsonError, readJsonBody } from "@/lib/security/request";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { formatTelegramPaymentReviewMessage, sendTelegramMessage } from "@/lib/orders/telegram";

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

  // Notify the owner once per submission. Telegram failure never blocks the customer's payment submission.
  const telegramToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const telegramChatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (telegramToken && telegramChatId) {
    const { data: inserted, error: ledgerError } = await admin.from("payment_telegram_notifications")
      .insert({ submission_id: submissionId, status: "sending" })
      .select("submission_id").maybeSingle();
    let claimed = Boolean(inserted);
    if (!claimed && ledgerError?.code === "23505") {
      const { data: retry } = await admin.from("payment_telegram_notifications")
        .update({ status: "sending", failure_code: null, updated_at: new Date().toISOString() })
        .eq("submission_id", submissionId).eq("status", "failed")
        .select("submission_id").maybeSingle();
      claimed = Boolean(retry);
    }
    if (claimed) {
      const [orderDetails, paymentDetails] = await Promise.all([
        admin.from("orders").select("order_number").eq("id", orderId).maybeSingle(),
        admin.from("payment_submissions").select("method,sender_phone,transaction_reference,amount_bdt")
          .eq("id", submissionId).maybeSingle(),
      ]);
      if (orderDetails.data && paymentDetails.data) {
        const message = formatTelegramPaymentReviewMessage({
          orderNumber: orderDetails.data.order_number,
          method: paymentDetails.data.method,
          senderPhone: paymentDetails.data.sender_phone,
          transactionReference: paymentDetails.data.transaction_reference,
          amountBdt: Number(paymentDetails.data.amount_bdt),
        });
        const result = await sendTelegramMessage(telegramToken, telegramChatId, message, {
          inline_keyboard: [[
            { text: "✅ Verify payment", callback_data: `pay_yes:${submissionId}` },
            { text: "✖ Reject payment", callback_data: `pay_no:${submissionId}` },
          ]],
        });
        await admin.from("payment_telegram_notifications").update({
          status: result.ok ? "sent" : "failed",
          failure_code: result.failureCode ?? null,
          updated_at: new Date().toISOString(),
        }).eq("submission_id", submissionId);
      } else {
        await admin.from("payment_telegram_notifications").update({
          status: "failed", failure_code: "payment-details-unavailable", updated_at: new Date().toISOString(),
        }).eq("submission_id", submissionId);
      }
    }
  }

  return NextResponse.json({
    paymentSubmissionId: submissionId,
    paymentStatus: "pending_verification",
    message: "Your payment details were submitted. Payment remains pending until the store verifies the transaction.",
  }, { headers: { "Cache-Control": "no-store" } });
}
