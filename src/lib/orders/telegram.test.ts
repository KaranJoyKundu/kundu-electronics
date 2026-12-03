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
  assert.equal(keyboard?.inline_keyboard[0][0].callback_data, `stk_yes:${id}`);
  assert.equal(keyboard?.inline_keyboard[0][1].callback_data, `stk_no:${id}`);
  assert.equal(keyboard?.inline_keyboard.at(-1)?.[0].callback_data, `cancel_prompt:${id}`);
});

test("Telegram keyboard advances COD and fulfilment actions in order", () => {
  const id = "22222222-2222-4222-8222-222222222222";
  const cod = buildTelegramOrderKeyboard({
    id, orderStatus: "awaiting_payment", stockStatus: "reserved",
    paymentStatus: "not_submitted", paymentPreference: "cash_on_delivery",
  });
  assert.equal(cod?.inline_keyboard[0][0].callback_data, `cod:${id}`);

  const delivery = buildTelegramOrderKeyboard({
    id, orderStatus: "confirmed", stockStatus: "reserved", paymentStatus: "verified",
    paymentPreference: "online_payment", fulfilmentStatus: "packed",
  });
  assert.equal(delivery?.inline_keyboard[0][0].callback_data, `ful_shipped:${id}`);
});

test("Telegram keyboard verifies only pending payment submissions", () => {
  const id = "33333333-3333-4333-8333-333333333333";
  const keyboard = buildTelegramOrderKeyboard({
    id, orderStatus: "awaiting_payment", stockStatus: "reserved",
    paymentStatus: "pending_verification", paymentPreference: "online_payment",
    paymentSubmissionId: id,
  });
  assert.equal(keyboard?.inline_keyboard[0][0].callback_data, `pay_yes:${id}`);
  assert.equal(keyboard?.inline_keyboard[0][1].callback_data, `pay_no:${id}`);
  const withoutSubmission = buildTelegramOrderKeyboard({
    id, orderStatus: "awaiting_payment", stockStatus: "reserved",
    paymentStatus: "not_submitted", paymentPreference: "online_payment",
  });
  assert.equal(
    withoutSubmission?.inline_keyboard.flat().some(button => button.callback_data.startsWith("pay_")) ?? false,
    false,
  );
  assert.equal(
    keyboard?.inline_keyboard.flat().some(button => button.callback_data.startsWith("cancel_")) ?? false,
    false,
  );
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
  assert.equal(shipped?.inline_keyboard.flat().some(button => button.callback_data.startsWith("cancel_")) ?? false, false);
  assert.equal(delivered?.inline_keyboard.flat().some(button => button.callback_data.startsWith("cancel_")) ?? false, false);
});

test("Telegram payment review message escapes references and warns to verify the receiving account", () => {
  const message = formatTelegramPaymentReviewMessage({
    orderNumber: "KE-001", method: "bkash", senderPhone: "+880123456789",
    transactionReference: "<unsafe&ref>", amountBdt: 500,
  });
  assert.ok(message.includes("&lt;unsafe&amp;ref&gt;"));
  assert.ok(message.includes("receiving bKash/Nagad account"));
});
