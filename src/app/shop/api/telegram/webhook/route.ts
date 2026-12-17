import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import {
  buildTelegramOrderKeyboard,
  editTelegramMessage,
  editTelegramReplyMarkup,
  formatTelegramOrderMessage,
  sendTelegramMessage,
} from "@/lib/orders/telegram";
import { syncDeliveredOrderToSalesLog } from "@/lib/orders/sales-log-sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type TelegramCallbackUpdate = {
  message?: { text?: string; from?: { id?: number }; chat?: { id?: number } };
  callback_query?: {
    id?: string;
    data?: string;
    from?: { id?: number };
    message?: {
      message_id?: number;
      chat?: { id?: number };
      reply_markup?: { inline_keyboard?: Array<Array<{ callback_data?: string; text?: string; url?: string }>> };
    };
  };
};

type OrderState = {
  order_status: string;
  stock_status: string;
  payment_status: string;
  payment_preference: string | null;
  fulfilment_status: string;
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

function actionAlreadyApplied(action: string, order: OrderState, paymentStatus?: string | null): boolean {
  if (action === "stk_yes") {
    return ["awaiting_payment", "confirmed"].includes(order.order_status)
      && ["reserved", "confirmed_untracked"].includes(order.stock_status);
  }
  if (action === "stk_no") return order.order_status === "cancelled" && order.stock_status === "unavailable";
  if (action === "cod") {
    return order.order_status === "confirmed" && order.payment_preference === "cash_on_delivery"
      && order.payment_status === "not_submitted";
  }
  if (action === "pay_yes" || action === "pay_force_yes") return paymentStatus === "verified";
  if (action === "pay_no") return paymentStatus === "rejected";
  if (action.startsWith("ful_")) return order.fulfilment_status === action.slice(4);
  if (action === "cod_paid") {
    return order.order_status === "confirmed" && order.fulfilment_status === "delivered"
      && order.payment_preference === "cash_on_delivery" && order.payment_status === "verified";
  }
  if (action === "cancel_yes") return order.order_status === "cancelled";
  return false;
}

function actionIsStale(action: string, order: OrderState, paymentStatus?: string | null): boolean {
  if (action.startsWith("ful_")) {
    const next: Record<string, string> = {
      unfulfilled: "processing",
      processing: "packed",
      packed: "shipped",
      shipped: "delivered",
    };
    const target = action.slice(4);
    return order.fulfilment_status !== target && next[order.fulfilment_status] !== target;
  }
  if (action === "cod") {
    return order.order_status !== "awaiting_payment"
      || order.payment_preference !== "cash_on_delivery"
      || order.payment_status !== "not_submitted"
      || !["reserved", "confirmed_untracked"].includes(order.stock_status);
  }
  if ((action === "pay_yes" || action === "pay_no")
    && (paymentStatus !== "pending_verification" || order.order_status !== "awaiting_payment")) return true;
  if (action === "pay_force_yes"
    && (paymentStatus !== "pending_verification" || !["awaiting_payment", "confirmed"].includes(order.order_status))) return true;
  if (action === "stk_yes" || action === "stk_no") {
    return order.order_status !== "pending_stock_confirmation" || order.stock_status !== "pending_confirmation";
  }
  if (action === "cod_paid") {
    return order.payment_preference !== "cash_on_delivery"
      || order.fulfilment_status !== "delivered"
      || order.payment_status !== "not_submitted";
  }
  if (action === "cancel_yes") return order.order_status === "cancelled";
  return false;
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

  const incoming = update.message;
  if (incoming?.text?.trim().startsWith("/")) {
    const ownerMessage = String(incoming.from?.id ?? "") === chatId
      && String(incoming.chat?.id ?? "") === chatId;
    if (!ownerMessage) {
      await telegramCall(token, "sendMessage", { chat_id: chatId, text: "This command centre is restricted to the store owner." });
      return NextResponse.json({ ok: true });
    }
    const [rawCommand, ...args] = incoming.text.trim().split(/\\s+/);
    const command = (rawCommand ?? "").split("@")[0].toLowerCase();
    const admin = createAdminSupabaseClient();
    const origin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin;
    const link = (path: string) => new URL(path, origin).toString();
    let responseText = "";
    if (command === "/start" || command === "/help") {
      responseText = [
        "KUNDU ELECTRONICS · OWNER COMMAND CENTRE",
        "",
        "/dashboard or /refresh — store overview",
        "/stats — order totals",
        "/orders — latest orders",
        "/pending — orders needing attention",
        "/order ORDER_NUMBER — one order summary",
        "/reviews — latest customer reviews",
        "/products — open product management",
        "/inventory — open inventory management",
        "/support — open customer feedback",
        "",
        "Administrative links require your existing website admin sign-in."
      ].join("\\n");
    } else if (!admin) {
      responseText = "Store data is temporarily unavailable. Try again later.";
    } else if (command === "/dashboard" || command === "/refresh" || command === "/stats") {
      const [all, delivered, pending] = await Promise.all([
        admin.from("orders").select("id", { count: "exact", head: true }),
        admin.from("orders").select("id", { count: "exact", head: true }).eq("fulfilment_status", "delivered"),
        admin.from("orders").select("id", { count: "exact", head: true }).in("order_status", ["awaiting_payment", "pending_stock_confirmation"]),
      ]);
      responseText = [
        "KUNDU ELECTRONICS · STORE OVERVIEW",
        "",
        "Orders placed: " + (all.count ?? "Unavailable"),
        "Orders completed: " + (delivered.count ?? "Unavailable"),
        "Orders requiring attention: " + (pending.count ?? "Unavailable"),
        "",
        "Admin dashboard: " + link("/shop/admin"),
        "Orders: " + link("/shop/admin/orders"),
        "Reviews: " + link("/shop/admin/reviews"),
      ].join("\\n");
    } else if (command === "/orders" || command === "/pending") {
      let query = admin.from("orders").select("id,order_number,customer_name,total_bdt,order_status,payment_status,created_at").order("created_at", { ascending: false }).limit(10);
      if (command === "/pending") query = query.in("order_status", ["awaiting_payment", "pending_stock_confirmation"]);
      const { data, error } = await query;
      responseText = error ? "Could not load orders right now." : [
        command === "/pending" ? "ORDERS NEEDING ATTENTION" : "LATEST ORDERS",
        "",
        ...(data ?? []).map((order) => [
          order.order_number + " · " + order.customer_name,
          "৳" + Number(order.total_bdt).toLocaleString("en-BD") + " · " + order.order_status.replaceAll("_", " "),
          "Payment: " + order.payment_status.replaceAll("_", " "),
          link("/shop/admin/orders?order=" + order.id),
        ].join("\\n")),
        "",
        "Open all orders: " + link("/shop/admin/orders"),
      ].join("\\n");
    } else if (command === "/order") {
      const orderNumber = (args[0] ?? "").trim();
      if (!orderNumber || orderNumber.length > 80) responseText = "Usage: /order ORDER_NUMBER";
      else {
        const { data, error } = await admin.from("orders").select("id,order_number,customer_name,customer_phone,customer_email,delivery_address_line_1,delivery_area,delivery_city,total_bdt,order_status,stock_status,payment_status,fulfilment_status,created_at").eq("order_number", orderNumber).maybeSingle();
        responseText = error || !data ? "Order not found. Use its exact order number." : [
          "ORDER " + data.order_number,
          "Customer: " + data.customer_name,
          "Phone: " + data.customer_phone,
          "Email: " + (data.customer_email ?? "Not provided"),
          "Address: " + [data.delivery_address_line_1, data.delivery_area, data.delivery_city].filter(Boolean).join(", "),
          "Total: ৳" + Number(data.total_bdt).toLocaleString("en-BD"),
          "Order: " + data.order_status,
          "Stock: " + data.stock_status,
          "Payment: " + data.payment_status,
          "Fulfilment: " + data.fulfilment_status,
          "Admin: " + link("/shop/admin/orders?order=" + data.id),
        ].join("\\n");
      }
    } else if (command === "/reviews") {
      const { data, error } = await admin.from("customer_reviews").select("rating,review_text,status,created_at").order("created_at", { ascending: false }).limit(8);
      responseText = error ? "Could not load reviews right now." : [
        "LATEST CUSTOMER REVIEWS",
        "",
        ...(data ?? []).map((review) => "★".repeat(Math.max(0, Math.min(5, Number(review.rating)))) + " · " + (review.status ?? "unknown") + "\\n" + (review.review_text ?? "No written comment")),
        "",
        "Manage reviews: " + link("/shop/admin/reviews"),
      ].join("\\n");
    } else if (command === "/products") {
      responseText = "PRODUCT MANAGEMENT\\n" + link("/shop/admin/products");
    } else if (command === "/inventory") {
      responseText = "INVENTORY MANAGEMENT\\n" + link("/shop/admin/inventory");
    } else if (command === "/support") {
      responseText = "CUSTOMER FEEDBACK & SUPPORT\\n" + link("/shop/admin/feedback");
    } else {
      responseText = "Unknown command. Send /help to see available commands.";
    }
    await telegramCall(token, "sendMessage", { chat_id: chatId, text: responseText, disable_web_page_preview: true });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }

  const callback = update.callback_query;
  if (!callback?.id || !callback.data) return NextResponse.json({ ok: true });
  if (String(callback.from?.id ?? "") !== chatId || String(callback.message?.chat?.id ?? "") !== chatId) {
    await telegramCall(token, "answerCallbackQuery", {
      callback_query_id: callback.id, text: "This control is restricted to the store owner.", show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }

  const match = /^(ack|stk_yes|stk_no|cod|pay_yes|pay_force_yes|pay_no|ful_processing|ful_packed|ful_shipped|ful_delivered|cod_paid|cancel_prompt|cancel_yes|cancel_no):([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i.exec(callback.data);
  if (!match) {
    await telegramCall(token, "answerCallbackQuery", { callback_query_id: callback.id, text: "Unknown or expired action." });
    return NextResponse.json({ ok: true });
  }

  const [, action, id] = match;
  const messageId = callback.message?.message_id;
  if (action === "ack") {
    const remainingRows = (callback.message?.reply_markup?.inline_keyboard ?? [])
      .map((row) => row.filter((button) => button.callback_data !== callback.data))
      .filter((row) => row.length > 0);
    if (messageId) {
      await telegramCall(token, "editMessageReplyMarkup", {
        chat_id: chatId, message_id: messageId,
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
    if (messageId) {
      await telegramCall(token, "editMessageReplyMarkup", {
        chat_id: chatId, message_id: messageId,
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
  let paymentSubmissionStatus: string | null = null;
  if (action === "pay_yes" || action === "pay_force_yes" || action === "pay_no") {
    const { data: paymentSubmission } = await admin.from("payment_submissions")
      .select("order_id,status").eq("id", id).maybeSingle();
    associatedOrderId = paymentSubmission?.order_id ?? null;
    paymentSubmissionStatus = paymentSubmission?.status ?? null;
  }
  const orderId = associatedOrderId ?? id;
  const { data: beforeOrder, error: beforeError } = await admin.from("orders")
    .select("order_status,stock_status,payment_status,payment_preference,fulfilment_status")
    .eq("id", orderId).maybeSingle();
  if (beforeError || !beforeOrder) {
    await telegramCall(token, "answerCallbackQuery", {
      callback_query_id: callback.id, text: "Order not found or no longer available.", show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }

  const before = beforeOrder as OrderState;
  let alreadyApplied = actionAlreadyApplied(action, before, paymentSubmissionStatus);
  let staleAction = !alreadyApplied && actionIsStale(action, before, paymentSubmissionStatus);
  let actionError = false;

  if (!alreadyApplied && !staleAction && action !== "cancel_no") {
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
    } else if (action === "pay_force_yes") {
      ({ error } = await admin.rpc("verify_manual_payment_from_telegram_override", {
        p_submission_id: id,
        p_note: "Payment explicitly approved by owner using Telegram override.",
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
      const { data: afterOrder } = await admin.from("orders")
        .select("order_status,stock_status,payment_status,payment_preference,fulfilment_status")
        .eq("id", orderId).maybeSingle();
      let afterPaymentStatus = paymentSubmissionStatus;
      if (action === "pay_yes" || action === "pay_force_yes" || action === "pay_no") {
        const { data: paymentAfter } = await admin.from("payment_submissions")
          .select("status").eq("id", id).maybeSingle();
        afterPaymentStatus = paymentAfter?.status ?? null;
      }
      if (afterOrder) {
        alreadyApplied = actionAlreadyApplied(action, afterOrder as OrderState, afterPaymentStatus);
        staleAction = !alreadyApplied;
      }
      actionError = !alreadyApplied;
    }
  }

  const [orderResult, itemsResult, paymentResult] = await Promise.all([
    admin.from("orders").select("order_number,customer_name,customer_phone,customer_email,delivery_address_line_1,delivery_area,delivery_city,delivery_zone_name_snapshot,payment_preference,subtotal_bdt,delivery_charge_bdt,total_bdt,order_status,stock_status,payment_status,fulfilment_status,created_at").eq("id", orderId).maybeSingle(),
    admin.from("order_items").select("sku_snapshot,product_name_snapshot,variant_name_snapshot,quantity,line_total_bdt").eq("order_id", orderId),
    admin.from("payment_submissions").select("id").eq("order_id", orderId).eq("status", "pending_verification").order("submitted_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (orderResult.error || !orderResult.data || itemsResult.error) {
    await telegramCall(token, "answerCallbackQuery", {
      callback_query_id: callback.id, text: "The order action was checked, but its current details could not be loaded.", show_alert: true,
    });
    return NextResponse.json({ ok: true });
  }

  const currentOrder = orderResult.data;
  // Telegram is also an owner-controlled fulfilment channel. Sync here as well
  // so deliveries made from inline buttons are not missed.
  if (currentOrder.fulfilment_status === "delivered" && (action.startsWith("ful_") || action === "cod_paid")) {
    const salesLogResult = await syncDeliveredOrderToSalesLog(orderId);
    if (!salesLogResult.ok) {
      console.error("Telegram order action saved, but Sales Log sync failed.", {
        orderId,
        failureCode: salesLogResult.failureCode ?? "unknown",
      });
    }
  }
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || request.nextUrl.origin;
  const adminUrl = new URL(`/admin/orders?order=${orderId}#order-details-${orderId}`, siteOrigin).toString();
  const completionNotes: Record<string, string> = {
    stk_yes: "Stock confirmation saved. The next payment action is available.",
    stk_no: "Order marked as unfulfillable and reserved stock released.",
    cod: "Cash-on-delivery order accepted. The next delivery action is available.",
    pay_yes: "Payment verified against the receiving wallet.",
    pay_force_yes: "Payment approved using the owner override. The order is confirmed.",
    pay_no: "Payment submission rejected.",
    ful_processing: "Fulfilment moved to processing.",
    ful_packed: "Order marked packed.",
    ful_shipped: "Order marked shipped. The 24-hour auto-delivery window starts from dispatch.",
    ful_delivered: "Order marked delivered. The customer can now leave a review.",
    cod_paid: "Cash-on-delivery collection recorded.",
    cancel_yes: "Order cancelled and reserved stock released.",
    cancel_no: "Cancellation dismissed. The order remains active.",
  };
  const statusNote = actionError
    ? "Action not applied. The current order state is shown below; use the refreshed controls."
    : staleAction
      ? "This button was out of date. No change was made; the current order state and next action are shown below."
      : alreadyApplied
        ? "This action was already applied. The current state and next available action are shown below."
        : completionNotes[action] ?? "Order state refreshed.";

  const keyboard = buildTelegramOrderKeyboard({
    id: orderId,
    orderStatus: currentOrder.order_status,
    stockStatus: currentOrder.stock_status,
    paymentStatus: currentOrder.payment_status,
    paymentPreference: currentOrder.payment_preference,
    fulfilmentStatus: currentOrder.fulfilment_status,
    paymentSubmissionId: paymentResult.data?.id ?? null,
    adminUrl,
    customerPhone: currentOrder.customer_phone,
    orderNumber: currentOrder.order_number,
  });
  const message = formatTelegramOrderMessage({
    orderNumber: currentOrder.order_number,
    customerName: currentOrder.customer_name,
    customerPhone: currentOrder.customer_phone,
    customerEmail: currentOrder.customer_email,
    addressLine: currentOrder.delivery_address_line_1,
    area: currentOrder.delivery_area,
    city: currentOrder.delivery_city,
    deliveryZone: currentOrder.delivery_zone_name_snapshot,
    paymentPreference: currentOrder.payment_preference,
    orderStatus: currentOrder.order_status,
    stockStatus: currentOrder.stock_status,
    paymentStatus: currentOrder.payment_status,
    fulfilmentStatus: currentOrder.fulfilment_status,
    subtotalBdt: Number(currentOrder.subtotal_bdt),
    deliveryBdt: Number(currentOrder.delivery_charge_bdt),
    totalBdt: Number(currentOrder.total_bdt),
    createdAt: new Date(currentOrder.created_at).toLocaleString("en-BD", {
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
    statusNote,
  });

  let currentMessageId = messageId ?? null;
  let telegramUpdated = false;
  if (currentMessageId) {
    const edited = await editTelegramMessage(token, chatId, currentMessageId, message, keyboard);
    telegramUpdated = edited.ok;
    if (!telegramUpdated) {
      await editTelegramReplyMarkup(token, chatId, currentMessageId, { inline_keyboard: [] });
      currentMessageId = null;
    }
  }
  if (!currentMessageId) {
    const sent = await sendTelegramMessage(token, chatId, message, keyboard);
    telegramUpdated = sent.ok && typeof sent.messageId === "number" && sent.messageId > 0;
    currentMessageId = telegramUpdated ? sent.messageId ?? null : null;
  }

  if (telegramUpdated && currentMessageId) {
    const now = new Date().toISOString();
    const { error: ledgerError } = await admin.from("order_telegram_notifications").upsert({
      order_id: orderId,
      status: "sent",
      sent_at: now,
      telegram_message_id: currentMessageId,
      failure_code: null,
      updated_at: now,
    }, { onConflict: "order_id" });
    if (ledgerError) console.error("Telegram order message updated but notification ledger could not be synchronized.", ledgerError.code);
  } else {
    console.error("Telegram order message could not be refreshed after an order callback.");
  }

  const callbackText = actionError
    ? "Not applied. The current order state is shown in the refreshed message."
    : staleAction
      ? "That button was out of date. The message now shows the current next step."
      : alreadyApplied
        ? "Already applied. The next available action has been refreshed."
        : "Saved. The next available order action is ready.";
  await telegramCall(token, "answerCallbackQuery", {
    callback_query_id: callback.id,
    text: telegramUpdated ? callbackText : "Order state checked, but Telegram could not refresh the message. Open /admin.",
    show_alert: !telegramUpdated || actionError || staleAction,
  });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
