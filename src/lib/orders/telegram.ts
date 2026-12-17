export interface TelegramOrderLine {
  name: string;
  variant?: string | null;
  sku?: string | null;
  quantity: number;
  lineTotalBdt: number;
}

export interface TelegramOrderNotification {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  addressLine: string;
  area?: string | null;
  city: string;
  deliveryZone?: string | null;
  orderStatus: string;
  stockStatus: string;
  paymentStatus: string;
  paymentPreference?: "cash_on_delivery" | "online_payment" | null;
  subtotalBdt: number;
  deliveryBdt: number;
  totalBdt: number;
  createdAt: string;
  items: TelegramOrderLine[];
  adminUrl: string;
  fulfilmentStatus?: string | null;
  statusNote?: string | null;
  paymentReview?: { method: string; senderPhone: string; transactionReference: string; amountBdt: number } | null;
}

export function escapeTelegramHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function safeText(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

function price(value: number): string {
  return Number.isFinite(value) ? `৳${Math.round(value).toLocaleString("en-BD")}` : "N/A";
}

export function formatTelegramOrderMessage(order: TelegramOrderNotification): string {
  const address = [order.addressLine, order.area, order.city, order.deliveryZone]
    .filter(Boolean).map((part) => escapeTelegramHtml(safeText(part as string, 120))).join(", ");
  const itemLines = order.items.map((item) => {
    const name = escapeTelegramHtml(safeText(item.name, 120));
    const variant = item.variant ? ` · ${escapeTelegramHtml(safeText(item.variant, 80))}` : "";
    const sku = item.sku ? ` [${escapeTelegramHtml(safeText(item.sku, 60))}]` : "";
    return `• ${name}${variant}${sku} × ${Math.max(0, Math.floor(item.quantity))} — ${price(item.lineTotalBdt)}`;
  });

  const head = [
    "🛒 <b>NEW KUNDU ELECTRONICS ORDER</b>",
    "",
    `📦 <b>Order:</b> ${escapeTelegramHtml(safeText(order.orderNumber, 80))}`,
    `🕒 ${escapeTelegramHtml(safeText(order.createdAt, 80))}`,
    "",
    "👤 <b>Customer</b>",
    `Name: ${escapeTelegramHtml(safeText(order.customerName, 120))}`,
    `Phone: ${escapeTelegramHtml(safeText(order.customerPhone, 80))}`,
    ...(order.customerEmail ? [`Email: ${escapeTelegramHtml(safeText(order.customerEmail, 120))}`] : []),
    `Address: ${address}`,
    "",
    "🧾 <b>Items</b>",
  ];
  const totals = [
    "",
    `Subtotal: ${price(order.subtotalBdt)}`,
    `Delivery: ${price(order.deliveryBdt)}`,
    `💰 <b>Total: ${price(order.totalBdt)}</b>`,
    `Payment preference: ${order.paymentPreference === "cash_on_delivery" ? "Cash on delivery" : order.paymentPreference === "online_payment" ? "Online payment" : "Legacy / unspecified"}`,
    ...(order.paymentReview ? [
      "",
      "💳 <b>PAYMENT SUBMISSION</b>",
      `Method: ${escapeTelegramHtml(safeText(order.paymentReview.method.toUpperCase(), 24))}`,
      `Sender: ${escapeTelegramHtml(safeText(order.paymentReview.senderPhone, 60))}`,
      `Transaction ID: <code>${escapeTelegramHtml(safeText(order.paymentReview.transactionReference, 100))}</code>`,
      `Amount: <b>${price(order.paymentReview.amountBdt)}</b>`,
      "⚠️ Verify in the receiving wallet before approving.",
    ] : []),
    "",
    `Order status: ${escapeTelegramHtml(safeText(order.orderStatus.replaceAll("_", " "), 80))}`,
    `Stock status: ${escapeTelegramHtml(safeText(order.stockStatus.replaceAll("_", " "), 80))}`,
    `Payment status: ${escapeTelegramHtml(safeText(order.paymentStatus.replaceAll("_", " "), 80))}`,
    `Fulfilment status: ${escapeTelegramHtml(safeText((order.fulfilmentStatus ?? "unfulfilled").replaceAll("_", " "), 80))}`,
    ...(order.statusNote ? ["", escapeTelegramHtml(safeText(order.statusNote, 240))] : []),
    "",
    `🔗 <a href="${escapeTelegramHtml(safeText(order.adminUrl, 400))}">Open admin orders</a>`,
  ];

  const included = [...itemLines];
  const build = () => [...head, ...(included.length ? included : ["• (item details unavailable)"]),
    ...(itemLines.length > included.length ? [`… ${itemLines.length - included.length} more item line(s)`] : []), ...totals].join("\n");
  let message = build();
  // Remove full item lines, never cut markup mid-tag; keep order totals/status/admin link.
  while (message.length > 3900 && included.length) {
    included.pop();
    message = build();
  }
  return message.length <= 3900 ? message : `${[...head.slice(0, 8), "Address: (omitted: message too long)", "", "🧾 <b>Items</b>", "• (details omitted)", ...totals].join("\n")}`;
}

export type TelegramInlineKeyboardButton =
  | { text: string; callback_data: string }
  | { text: string; url: string };

export interface TelegramInlineKeyboard {
  inline_keyboard: Array<Array<TelegramInlineKeyboardButton>>;
}

export interface TelegramOrderActionState {
  id: string;
  orderStatus: string;
  stockStatus: string;
  paymentStatus: string;
  paymentPreference?: string | null;
  fulfilmentStatus?: string | null;
  paymentSubmissionId?: string | null;
  adminUrl?: string | null;
  customerPhone?: string | null;
  orderNumber?: string | null;
}

export function buildTelegramOrderKeyboard(order: TelegramOrderActionState): TelegramInlineKeyboard {
  const rows: TelegramInlineKeyboard["inline_keyboard"] = [
    [{ text: "✅ Mark as reviewed", callback_data: `ack:${order.id}` }],
  ];
  if (order.orderStatus === "pending_stock_confirmation" && order.stockStatus === "pending_confirmation") {
    rows.push([
      { text: "✅ Stock confirmed", callback_data: `stk_yes:${order.id}` },
      { text: "❌ Cannot fulfil", callback_data: `stk_no:${order.id}` },
    ]);
  } else if (order.orderStatus === "awaiting_payment" && order.paymentPreference === "cash_on_delivery"
    && order.paymentStatus === "not_submitted" && ["reserved", "confirmed_untracked"].includes(order.stockStatus)) {
    rows.push([{ text: "✅ Confirm COD order", callback_data: `cod:${order.id}` }]);
  } else if (order.orderStatus === "awaiting_payment" && order.paymentStatus === "pending_verification"
    && order.paymentSubmissionId) {
    rows.push([
      { text: "✅ Verify bKash/Nagad", callback_data: `pay_yes:${order.paymentSubmissionId}` },
      { text: "✖ Reject payment", callback_data: `pay_no:${order.paymentSubmissionId}` },
    ]);
  } else if (order.orderStatus === "confirmed") {
    const next: Record<string, string> = { unfulfilled: "processing", processing: "packed", packed: "shipped", shipped: "delivered" };
    const nextStatus = order.fulfilmentStatus ? next[order.fulfilmentStatus] : undefined;
    if (nextStatus) rows.push([{ text: `Update delivery: ${nextStatus}`, callback_data: `ful_${nextStatus}:${order.id}` }]);
    if (order.paymentPreference === "cash_on_delivery" && order.fulfilmentStatus === "delivered" && order.paymentStatus === "not_submitted") {
      rows.push([{ text: "💵 Mark COD collected", callback_data: `cod_paid:${order.id}` }]);
    }
  }
  const canCancel = order.orderStatus === "pending_stock_confirmation"
    || (order.orderStatus === "awaiting_payment"
      && !["pending_verification", "verified", "refunded"].includes(order.paymentStatus));
  if (canCancel) {
    rows.push([{ text: "Cancel order…", callback_data: `cancel_prompt:${order.id}` }]);
  }

  const quickLinks: TelegramInlineKeyboard["inline_keyboard"][number] = [];
  if (order.adminUrl) quickLinks.push({ text: "📋 Open admin order", url: order.adminUrl });
  if (quickLinks.length) rows.push(quickLinks);

  const phoneDigits = (order.customerPhone ?? "").replace(/\D/g, "");
  const whatsappNumber = phoneDigits.startsWith("0") ? `88${phoneDigits}` : phoneDigits;
  if (whatsappNumber.length >= 11 && whatsappNumber.length <= 15) {
    const reference = order.orderNumber ? ` for order ${order.orderNumber}` : "";
    const message = `Hello, I am contacting you from Kundu Electronics about your order${reference}.`;
    rows.push([{ text: "💬 Message customer", url: `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}` }]);
  }

  return { inline_keyboard: rows };
}

export function formatTelegramPaymentReviewMessage(input: {
  orderNumber: string; method: string; senderPhone: string; transactionReference: string; amountBdt: number;
}): string {
  return [
    "💳 <b>PAYMENT REVIEW REQUIRED</b>", "",
    `📦 <b>Order:</b> ${escapeTelegramHtml(safeText(input.orderNumber, 80))}`,
    `Method: ${escapeTelegramHtml(input.method.toUpperCase())}`,
    `Sender: ${escapeTelegramHtml(safeText(input.senderPhone, 60))}`,
    `Transaction ID: <code>${escapeTelegramHtml(safeText(input.transactionReference, 100))}</code>`,
    `Amount: <b>${price(input.amountBdt)}</b>`, "",
    "⚠️ Verify the transaction in the receiving bKash/Nagad account before approving. A submitted reference is not proof of payment.",
  ].join("\n");
}

type TelegramApiResponse = {
  ok?: boolean;
  error_code?: number;
  description?: string;
  result?: { message_id?: number };
};

function telegramFailure(responseOk: boolean, body: TelegramApiResponse) {
  return {
    ok: responseOk && body.ok === true,
    failureCode: !responseOk ? `http-${body.error_code ?? "error"}` : body.ok ? undefined : `telegram-${body.error_code ?? "unknown"}`,
    failureDetail: typeof body.description === "string" ? body.description.slice(0, 180) : undefined,
  };
}

export async function sendTelegramMessage(
  token: string, chatId: string, message: string, replyMarkup?: TelegramInlineKeyboard,
): Promise<{ ok: boolean; messageId?: number; failureCode?: string; failureDetail?: string }> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: "HTML", disable_web_page_preview: true, ...(replyMarkup ? { reply_markup: replyMarkup } : {}) }),
      signal: AbortSignal.timeout(8_000),
    });
    const body = await response.json() as TelegramApiResponse;
    const result = telegramFailure(response.ok, body);
    return result.ok
      ? { ok: true, messageId: body.result?.message_id }
      : result;
  } catch {
    return { ok: false, failureCode: "network-or-timeout" };
  }
}

export async function editTelegramMessage(
  token: string,
  chatId: string,
  messageId: number,
  message: string,
  replyMarkup?: TelegramInlineKeyboard,
): Promise<{ ok: boolean; failureCode?: string; failureDetail?: string }> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/editMessageText`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      }),
      signal: AbortSignal.timeout(8_000),
    });
    const body = await response.json() as TelegramApiResponse;
    if (body.description?.toLowerCase().includes("message is not modified")) return { ok: true };
    return telegramFailure(response.ok, body);
  } catch {
    return { ok: false, failureCode: "network-or-timeout" };
  }
}

export async function editTelegramReplyMarkup(
  token: string,
  chatId: string,
  messageId: number,
  replyMarkup: TelegramInlineKeyboard,
): Promise<{ ok: boolean; failureCode?: string; failureDetail?: string }> {
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: replyMarkup }),
      signal: AbortSignal.timeout(8_000),
    });
    const body = await response.json() as TelegramApiResponse;
    if (body.description?.toLowerCase().includes("message is not modified")) return { ok: true };
    return telegramFailure(response.ok, body);
  } catch {
    return { ok: false, failureCode: "network-or-timeout" };
  }
}
