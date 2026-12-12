import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = process.cwd();
const syncSource = readFileSync(join(root, "src/lib/orders/sales-log-sync.ts"), "utf8");
const appsScript = readFileSync(join(root, "integrations/google-apps-script/SalesLog.gs"), "utf8");
const adminActions = readFileSync(join(root, "src/app/admin/(protected)/actions.ts"), "utf8");
const telegramWebhook = readFileSync(join(root, "src/app/api/telegram/webhook/route.ts"), "utf8");
const cronRoute = readFileSync(join(root, "src/app/api/cron/sales-log-sync/route.ts"), "utf8");

test("Sales Log sync is server-only and signs payloads with HMAC", () => {
  assert.match(syncSource, /import "server-only"/);
  assert.match(syncSource, /createHmac\("sha256"/);
  assert.match(syncSource, /GOOGLE_SHEETS_SALES_LOG_WEBHOOK_SECRET/);
  assert.doesNotMatch(syncSource, /NEXT_PUBLIC_GOOGLE_SHEETS/);
  assert.match(syncSource, /safeReceiverErrors\.has\(receiverError\)/);
  assert.match(syncSource, /sales-log-rejected-\$\{receiverError\}/);
});

test("Sales Log sync sends only the minimum customer data and never supplier costs", () => {
  assert.match(syncSource, /unit_price_bdt/);
  assert.match(syncSource, /customer_name/);
  assert.doesNotMatch(syncSource, /customer_phone|customer_email|delivery_address/);
  assert.match(syncSource, /Cost override intentionally remains blank/);
});

test("Apps Script validates headers, deduplicates invoices, and writes only to completely empty rows", () => {
  assert.match(appsScript, /getSheetByName\(SALES_LOG_TAB\)/);
  assert.match(appsScript, /SALES_LOG_HEADERS\.some/);
  assert.match(appsScript, /existingRefs\.includes\(payload\.orderRef\)/);
  assert.match(appsScript, /Search from row 2 every time/);
  assert.match(appsScript, /existingGrid\[i\]\.every\(function\(cell\)/);
  assert.match(appsScript, /emptyRows\.push\(firstDataRow \+ i\)/);
  assert.match(appsScript, /sheet\.getRange\(emptyRows\[index\], 1, 1, 9\)\.setValues\(\[values\]\)/);
  assert.doesNotMatch(appsScript, /Math\.max\(sheet\.getLastRow\(\) \+ 1, 6\)/);
  assert.match(appsScript, /constantTimeEqual_\(expected, envelope\.signature\.toLowerCase\(\)\)/);
});

test("both admin and Telegram delivery actions trigger Sales Log synchronization", () => {
  assert.match(adminActions, /if \(status === "delivered"\) scheduleSalesLogSync\(orderId\)/);
  assert.match(telegramWebhook, /syncDeliveredOrderToSalesLog\(orderId\)/);
});

test("daily reconciliation runs auto-delivery and retries recent delivered orders", () => {
  assert.match(cronRoute, /auto_deliver_shipped_orders/);
  assert.match(cronRoute, /fulfilment_status", "delivered"/);
  assert.match(cronRoute, /syncDeliveredOrderToSalesLog\(order\.id\)/);
});
