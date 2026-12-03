import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { buildTelegramOrderKeyboard } from "@/lib/orders/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 20;

type TelegramCallbackUpdate = {
  callback_query?: {
    id?: string;
    data?: string;
    from?: { id?: number };
    message?: {
      message_id?: number;
      text?: string;
      chat?: { id?: number };
      reply_markup?: { inline_keyboard?: Array<Array<{ callback_data?: string; text?: string; url?: string }>> };
    };
  };
};

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function telegramCall(token: string, method: string, payload: Record<string, unknown>) {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(6_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const providedSecret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();

  if (!expectedSecret || expectedSecret.length < 32 || !safeEqual(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized webhook." }, { status: 401 });
  }
  if (!chatId || !token || !/^-?\d+$/.test(chatId)) {
    return NextResponse.json({ error: "Telegram administration is not configured." }, { status: 503 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 32_768) return NextResponse.json({ error: "Payload too large." }, { status: 413 });

  let update: TelegramCallbackUpdate;
  try {
    update = await request.json() as TelegramCallbackUpdate;
  } catch {
    return NextResponse.json({ ok: true });
  }

  const callback = update.callback_query;
  if (!callback?.id || !callback.data) return NextResponse.json({ ok: true });
  if (String(callback.from?.id ?? "") !== chatId || String(callback.message?.chat?.id ?? "") !== chatId) {
    await telegramCall(token, "answerCallbackQuery", {
      callback_query_id: callback.id, text: "This control is restricted to the store owner.", show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }

  const match = /^(ack|stk_yes|stk_no|cod|pay_yes|pay_no|ful_processing|ful_packed|ful_shipped|ful_delivered|cod_paid|cancel_prompt|cancel_yes|cancel_no):([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(callback.data);
  if (!match) {
    await telegramCall(token, "answerCallbackQuery", { callback_query_id: callback.id, text: "Unknown or expired action." });
    return NextResponse.json({ ok: true });
  }

  const [, action, id] = match;
  if (action === "ack") {
    const remainingRows = (callback.message?.reply_markup?.inline_keyboard ?? [])
      .map((row) => row.filter((button) => button.callback_data !== callback.data))
      .filter((row) => row.length > 0);
    if (callback.message?.message_id && remainingRows.length) {
      await telegramCall(token, "editMessageReplyMarkup", {
        chat_id: chatId,
        message_id: callback.message.message_id,
        reply_markup: { inline_keyboard: remainingRows },
      });
    }
    await telegramCall(token, "answerCallbackQuery", {
      callback_query_id: callback.id,
      text: "Order notification marked as reviewed. Order and payment status are unchanged.",
      show_alert: true,
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }
  if (action === "cancel_prompt") {
    if (callback.message?.message_id) {
      await telegramCall(token, "editMessageReplyMarkup", {
        chat_id: chatId,
        message_id: callback.message.message_id,
        reply_markup: { inline_keyboard: [[
          { text: "⚠️ Yes, cancel order", callback_data: `cancel_yes:${id}` },
          { text: "Keep order", callback_data: `cancel_no:${id}` },
        ]] },
      });
    }
    await telegramCall(token, "answerCallbackQuery", {
      callback_query_id: callback.id, text: "Confirm cancellation. Reserved stock will be released.", show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }
  const admin = createAdminSupabaseClient();
  if (!admin) {
    await telegramCall(token, "answerCallbackQuery", { callback_query_id: callback.id, text: "Order service is unavailable.", show_alert: true });
    return NextResponse.json({ ok: true });
  }

  let associatedOrderId: string | null = null;
  if (action === "pay_yes" || action === "pay_no") {
    const { data: paymentSubmission } = await admin.from("payment_submissions")
      .select("order_id").eq("id", id).maybeSingle();
    associatedOrderId = paymentSubmission?.order_id ?? null;
  }

  let error: { message?: string } | null = null;
  if (action === "stk_yes" || action === "stk_no") {
    ({ error } = await admin.rpc("confirm_order_stock", {
      p_order_id: id,
      p_available: action === "stk_yes",
      p_note: action === "stk_yes" ? "Physical stock confirmed by owner via Telegram." : "Owner confirmed stock is unavailable via Telegram.",
    }));
  } else if (action === "cod") {
    ({ error } = await admin.rpc("confirm_cash_on_delivery_order", {
      p_order_id: id, p_note: "COD order accepted by owner via Telegram.",
    }));
  } else if (action === "pay_yes" || action === "pay_no") {
    ({ error } = await admin.rpc("verify_manual_payment", {
      p_submission_id: id,
      p_result: action === "pay_yes" ? "verified" : "rejected",
      p_rejection_reason: action === "pay_no" ? "The transaction could not be verified in the receiving account." : null,
      p_note: action === "pay_yes"
        ? "Owner verified the transaction in the receiving account via Telegram."
        : "Payment rejected by owner via Telegram.",
    }));
  } else if (action.startsWith("ful_")) {
    const nextStatus = action.slice(4);
    ({ error } = await admin.rpc("update_order_fulfilment_status", {
      p_order_id: id, p_next_status: nextStatus, p_note: "Fulfilment updated by owner via Telegram.",
    }));
  } else if (action === "cod_paid") {
    ({ error } = await admin.rpc("mark_cash_on_delivery_collected", {
      p_order_id: id, p_note: "Cash on delivery collected and recorded by owner via Telegram.",
    }));
  } else if (action === "cancel_yes") {
    ({ error } = await admin.rpc("cancel_order_and_release_reservations", {
      p_order_id: id, p_reason: "Order cancelled by owner via Telegram.",
    }));
  }

  if (error) {
    await telegramCall(token, "answerCallbackQuery", {
      callback_query_id: callback.id,
      text: "Not applied. The order may have changed; check the live status in /admin.",
      show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }

  const priorText = callback.message?.text ?? "Kundu Electronics order";
  let replyMarkup: ReturnType<typeof buildTelegramOrderKeyboard> | undefined;
  const completionMessages: Record<string, string> = {
    stk_yes: "✅ <b>Stock confirmation saved.</b> The order is ready for its next payment step.",
    stk_no: "⚠️ <b>Order marked as unfulfillable.</b> The customer order tracker has been updated.",
    cod: "✅ <b>Cash-on-delivery order accepted.</b> The order is ready for processing.",
    pay_yes: "✅ <b>Payment verified.</b> You confirmed the transfer in the receiving wallet.",
    pay_no: "✖ <b>Payment rejected.</b> The submitted reference was not accepted.",
    ful_processing: "✅ <b>Fulfilment moved to processing.</b>",
    ful_packed: "✅ <b>Order marked packed.</b>",
    ful_shipped: "✅ <b>Order marked shipped.</b> The 24-hour auto-delivery window starts from dispatch.",
    ful_delivered: "🎉 <b>Order marked delivered.</b> The customer can now leave a review.",
    cod_paid: "💵 <b>Cash-on-delivery collection recorded.</b>",
    cancel_yes: "🛑 <b>Order cancelled.</b> Reserved stock was released and the customer tracker was updated.",
    cancel_no: "↩️ <b>Cancellation dismissed.</b> The order remains active.",
  };
  let completionText = completionMessages[action] ?? "✅ <b>Action recorded.</b>";
  const orderId = action.startsWith("pay_") ? associatedOrderId : id;
  if (orderId) {
    const { data: currentOrder } = await admin.from("orders")
      .select("order_number,customer_phone,order_status,stock_status,payment_status,payment_preference,fulfilment_status")
      .eq("id", orderId).maybeSingle();
    if (currentOrder) {
      const { data: pendingPayment } = await admin.from("payment_submissions")
        .select("id").eq("order_id", orderId).eq("status", "pending_verification")
        .order("submitted_at", { ascending: false }).limit(1).maybeSingle();
      let siteOrigin = request.nextUrl.origin;
      try {
        if (process.env.NEXT_PUBLIC_SITE_URL) siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL).origin;
      } catch { /* Keep the verified webhook request origin as a safe fallback. */ }
      replyMarkup = buildTelegramOrderKeyboard({
        id: orderId,
        orderStatus: currentOrder.order_status,
        stockStatus: currentOrder.stock_status,
        paymentStatus: currentOrder.payment_status,
        paymentPreference: currentOrder.payment_preference,
        fulfilmentStatus: currentOrder.fulfilment_status,
        paymentSubmissionId: pendingPayment?.id ?? null,
        adminUrl: new URL(`/admin/orders?order=${orderId}#order-details-${orderId}`, siteOrigin).toString(),
        orderUrl: new URL(`/orders/${orderId}`, siteOrigin).toString(),
        customerPhone: currentOrder.customer_phone,
        orderNumber: currentOrder.order_number,
      });
      completionText += `\n\nCurrent status: <b>${currentOrder.order_status.replaceAll("_", " ")}</b> · <b>${currentOrder.fulfilment_status}</b>`;
    }
  }
  const updatedText = `${priorText.slice(0, 3500)}\n\n${completionText}`;
  if (callback.message?.message_id) {
    await telegramCall(token, "editMessageText", {
      chat_id: chatId, message_id: callback.message.message_id,
      text: updatedText, parse_mode: "HTML", disable_web_page_preview: true,
      ...(replyMarkup ? { reply_markup: replyMarkup } : { reply_markup: { inline_keyboard: [] } }),
    });
  }
  await telegramCall(token, "answerCallbackQuery", {
    callback_query_id: callback.id,
    text: action === "cancel_no" ? "Cancellation dismissed. Order remains active." : "Saved. Order status updated.",
  });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
