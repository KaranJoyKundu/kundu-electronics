import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTelegramOrderKeyboard,
  escapeTelegramHtml,
  formatTelegramOrderMessage,
  formatTelegramPaymentReviewMessage,
} from "./telegram.ts";

test("Telegram HTML escaping protects customer-provided fields", () => {
  assert.equal(escapeTelegramHtml('<script a="x">&'), "&lt;script a=&quot;x&quot;&gt;&amp;");
});

test("order alert includes essential order/customer/address/totals and admin link", () => {
  const message = formatTelegramOrderMessage({
    orderNumber: "KE-123", customerName: "Ada", customerPhone: "+880123456789",
    customerEmail: "ada@example.test", addressLine: "Road 1", area: "Campus", city: "Khulna",
    deliveryZone: "KUET", orderStatus: "awaiting_payment", stockStatus: "in_stock",
    paymentStatus: "not_submitted", paymentPreference: "cash_on_delivery", subtotalBdt: 250, deliveryBdt: 60, totalBdt: 310,
    createdAt: "Nov 20, 2026", items: [{ name: "Breadboard", variant: "Full size", sku: "BB-01", quantity: 2, lineTotalBdt: 250 }],
    adminUrl: "https://shop.example/admin/orders",
  });
  for (const expected of ["KE-123", "Ada", "+880123456789", "Road 1", "Khulna", "Breadboard", "৳310", "Cash on delivery", "admin/orders"]) {
    assert.ok(message.includes(expected), `Expected Telegram message to include ${expected}`);
  }
});

test("order notification truncates oversized Telegram messages", () => {
  const message = formatTelegramOrderMessage({
    orderNumber: "KE-999", customerName: "A".repeat(200), customerPhone: "+880123456789",
    addressLine: "X".repeat(4_000), city: "Khulna", orderStatus: "awaiting_payment",
    stockStatus: "in_stock", paymentStatus: "not_submitted", subtotalBdt: 100, deliveryBdt: 50, totalBdt: 150,
    createdAt: "now", items: Array.from({ length: 100 }, (_, i) => ({ name: `Item ${i} ${"x".repeat(100)}`, quantity: 1, lineTotalBdt: 10 })),
    adminUrl: "https://shop.example/admin/orders",
  });
  assert.ok(message.length <= 3900);
  assert.ok(message.includes("Open admin orders"));
  assert.ok(message.includes("more item line(s)"));
});


test("Telegram keyboard exposes stock confirmation only while stock is pending", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const keyboard = buildTelegramOrderKeyboard({
    id, orderStatus: "pending_stock_confirmation", stockStatus: "pending_confirmation",
    paymentStatus: "not_submitted",
  });
  const callbackData = keyboard?.inline_keyboard.flat()
    .filter((button): button is { text: string; callback_data: string } => "callback_data" in button)
    .map((button) => button.callback_data) ?? [];
  const firstButton = keyboard?.inline_keyboard[0][0];
  assert.ok(firstButton && "callback_data" in firstButton && firstButton.callback_data === `ack:${id}`);
  assert.ok(callbackData.includes(`stk_yes:${id}`));
  assert.ok(callbackData.includes(`stk_no:${id}`));
  assert.ok(callbackData.includes(`cancel_prompt:${id}`));
});

test("Telegram keyboard advances COD and fulfilment actions in order", () => {
  const id = "22222222-2222-4222-8222-222222222222";
  const cod = buildTelegramOrderKeyboard({
    id, orderStatus: "awaiting_payment", stockStatus: "reserved",
    paymentStatus: "not_submitted", paymentPreference: "cash_on_delivery",
  });
  assert.ok(cod?.inline_keyboard.flat().some((button) => "callback_data" in button && button.callback_data === `cod:${id}`));

  const delivery = buildTelegramOrderKeyboard({
    id, orderStatus: "confirmed", stockStatus: "reserved", paymentStatus: "verified",
    paymentPreference: "online_payment", fulfilmentStatus: "packed",
  });
  assert.ok(delivery?.inline_keyboard.flat().some((button) => "callback_data" in button && button.callback_data === `ful_shipped:${id}`));
});

test("Telegram order status refresh includes current fulfilment and escapes its status note", () => {
  const message = formatTelegramOrderMessage({
    orderNumber: "KE-777", customerName: "Joy", customerPhone: "+8801712345678",
    addressLine: "Campus", city: "Khulna", orderStatus: "confirmed", stockStatus: "reserved",
    paymentStatus: "not_submitted", paymentPreference: "cash_on_delivery", fulfilmentStatus: "shipped",
    subtotalBdt: 500, deliveryBdt: 0, totalBdt: 500, createdAt: "today", items: [],
    adminUrl: "https://shop.example/admin/orders", statusNote: "<script>status</script>",
  });
  assert.ok(message.includes("Fulfilment status: shipped"));
  assert.ok(message.includes("&lt;script&gt;status&lt;/script&gt;"));
  assert.ok(!message.includes("<script>"));
});

test("Telegram keyboard verifies only pending payment submissions", () => {
  const id = "33333333-3333-4333-8333-333333333333";
  const keyboard = buildTelegramOrderKeyboard({
    id, orderStatus: "awaiting_payment", stockStatus: "reserved",
    paymentStatus: "pending_verification", paymentPreference: "online_payment",
    paymentSubmissionId: id,
  });
  assert.ok(keyboard?.inline_keyboard.flat().some((button) => "callback_data" in button && button.callback_data === `pay_yes:${id}`));
  assert.ok(keyboard?.inline_keyboard.flat().some((button) => "callback_data" in button && button.callback_data === `pay_no:${id}`));
  const withoutSubmission = buildTelegramOrderKeyboard({
    id, orderStatus: "awaiting_payment", stockStatus: "reserved",
    paymentStatus: "not_submitted", paymentPreference: "online_payment",
  });
  assert.equal(
    withoutSubmission?.inline_keyboard.flat().some(button => "callback_data" in button && button.callback_data.startsWith("pay_")) ?? false,
    false,
  );
  assert.equal(
    keyboard?.inline_keyboard.flat().some(button => "callback_data" in button && button.callback_data.startsWith("cancel_")) ?? false,
    false,
  );
});

test("Confirmed COD orders expose the next fulfilment action", () => {
  const id = "66666666-6666-4666-8666-666666666666";
  const keyboard = buildTelegramOrderKeyboard({
    id, orderStatus: "confirmed", stockStatus: "reserved",
    paymentStatus: "not_submitted", paymentPreference: "cash_on_delivery",
    fulfilmentStatus: "unfulfilled",
  });
  const actions = keyboard.inline_keyboard.flat()
    .filter((button): button is { text: string; callback_data: string } => "callback_data" in button)
    .map((button) => button.callback_data);
  assert.ok(actions.includes(`ful_processing:${id}`));
  assert.ok(!actions.some((action) => action.startsWith("cod:")));
});

test("Telegram keyboard hides cancellation after shipment or delivery", () => {
  const id = "44444444-4444-4444-8444-444444444444";
  const shipped = buildTelegramOrderKeyboard({
    id, orderStatus: "confirmed", stockStatus: "reserved", paymentStatus: "verified",
    fulfilmentStatus: "shipped",
  });
  const delivered = buildTelegramOrderKeyboard({
    id, orderStatus: "confirmed", stockStatus: "reserved", paymentStatus: "verified",
    fulfilmentStatus: "delivered",
  });
  assert.equal(shipped?.inline_keyboard.flat().some(button => "callback_data" in button && button.callback_data.startsWith("cancel_")) ?? false, false);
  assert.equal(delivered?.inline_keyboard.flat().some(button => "callback_data" in button && button.callback_data.startsWith("cancel_")) ?? false, false);
});

test("Telegram payment review message escapes references and warns to verify the receiving account", () => {
  const message = formatTelegramPaymentReviewMessage({
    orderNumber: "KE-001", method: "bkash", senderPhone: "+880123456789",
    transactionReference: "<unsafe&ref>", amountBdt: 500,
  });
  assert.ok(message.includes("&lt;unsafe&amp;ref&gt;"));
  assert.ok(message.includes("receiving bKash/Nagad account"));
});

test("Telegram order keyboard adds acknowledgement and direct support links", () => {
  const id = "55555555-5555-4555-8555-555555555555";
  const keyboard = buildTelegramOrderKeyboard({
    id, orderStatus: "awaiting_payment", stockStatus: "reserved",
    paymentStatus: "not_submitted", paymentPreference: "cash_on_delivery",
    adminUrl: "https://shop.example/admin/orders#order-555",
    customerPhone: "+8801712345678",
    orderNumber: "KE-555",
  });
  const buttons = keyboard.inline_keyboard.flat();
  assert.ok(buttons.some((button) => "callback_data" in button && button.callback_data === `ack:${id}`));
  assert.ok(buttons.some((button) => "url" in button && button.url.includes("/admin/orders#order-555")));
  assert.ok(buttons.some((button) => "url" in button && button.url.includes("wa.me/8801712345678")));
});
