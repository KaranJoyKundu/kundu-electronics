/**
 * Kundu Electronics — delivered-order Sales Log receiver.
 *
 * Deploy as a Web App that executes as the spreadsheet owner. Access may be set
 * to Anyone because every request is authenticated with the shared HMAC secret.
 * Keep the secret in Script Properties, never in this source file.
 *
 * Required Script Properties:
 *   SALES_LOG_SPREADSHEET_ID = 1OhxLwXlNZZiWjSLo26ZOeGUgVL-BuSKj8OlGFkWJMOs
 *   SALES_LOG_HMAC_SECRET = same random secret as Vercel
 *
 * This script ONLY accesses the "Sales Log" worksheet and fills the first
 * completely empty data row (A:I), scanning from row 2 downward. Existing
 * manual entries and formulas are preserved wherever they are.
 */
const SALES_LOG_TAB = "Sales Log";
const SALES_LOG_HEADERS = [
  "Date", "Invoice / Ref", "Product", "Qty Sold",
  "Price Override (৳) optional", "Cost Override (৳) optional",
  "Discount (৳)", "Payment Method", "Customer / Notes"
];

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return json_({ ok: false, error: "empty-request" });
    }
    const envelope = JSON.parse(e.postData.contents);
    if (!envelope || !envelope.payload || typeof envelope.signature !== "string") {
      return json_({ ok: false, error: "invalid-envelope" });
    }

    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty("SALES_LOG_HMAC_SECRET");
    const spreadsheetId = props.getProperty("SALES_LOG_SPREADSHEET_ID");
    if (!secret || secret.length < 32 || !spreadsheetId) {
      return json_({ ok: false, error: "server-not-configured" });
    }

    const canonicalPayload = JSON.stringify(envelope.payload);
    const expected = hex_(Utilities.computeHmacSha256Signature(canonicalPayload, secret));
    if (!constantTimeEqual_(expected, envelope.signature.toLowerCase())) {
      return json_({ ok: false, error: "unauthorized" });
    }

    const payload = envelope.payload;
    if (payload.version !== 1 || payload.event !== "order.delivered" ||
        typeof payload.orderId !== "string" || !payload.orderId ||
        typeof payload.orderRef !== "string" || !payload.orderRef ||
        !Array.isArray(payload.rows) || payload.rows.length < 1 ||
        payload.rows.length > 100) {
      return json_({ ok: false, error: "invalid-payload" });
    }

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
      const sheet = spreadsheet.getSheetByName(SALES_LOG_TAB);
      if (!sheet) return json_({ ok: false, error: "sales-log-tab-not-found" });

      const header = sheet.getRange(1, 1, 1, SALES_LOG_HEADERS.length).getDisplayValues()[0];
      if (SALES_LOG_HEADERS.some((expectedHeader, index) =>
          String(header[index] || "").trim() !== expectedHeader)) {
        return json_({ ok: false, error: "sales-log-headers-mismatch" });
      }

      // The invoice reference is the idempotency key. Existing rows are read-only.
      const lastRow = sheet.getLastRow();
      if (lastRow >= 2) {
        const existingRefs = sheet.getRange(2, 2, lastRow - 1, 1)
          .getDisplayValues().flat().map(String);
        if (existingRefs.includes(payload.orderRef)) {
          return json_({ ok: true, duplicate: true, appended: 0 });
        }
      }

      const validRows = payload.rows.map(function(row) {
        if (!Array.isArray(row) || row.length !== 9) throw new Error("invalid-row");
        const qty = Number(row[3]);
        const price = row[4] === "" ? "" : Number(row[4]);
        const discount = row[6] === "" ? "" : Number(row[6]);
        if (!Number.isInteger(qty) || qty <= 0 || !String(row[2] || "").trim() ||
            (price !== "" && (!Number.isFinite(price) || price < 0)) ||
            (discount !== "" && (!Number.isFinite(discount) || discount < 0))) {
          throw new Error("invalid-row-values");
        }
        return [
          formatSalesDate_(payload.deliveredAt),
          safeCell_(payload.orderRef),
          safeCell_(String(row[2]).slice(0, 250)),
          qty,
          price,
          "", // Never accept or expose cost overrides from the website.
          discount,
          safeCell_(String(row[7] || "").slice(0, 80)),
          safeCell_(String(row[8] || "").slice(0, 120))
        ];
      });

      // Find the first fully empty A:I row for each item, scanning from row 2.
      // A formula is considered occupied even if its displayed result is blank.
      const firstDataRow = 2;
      const scanEndRow = Math.max(sheet.getLastRow(), firstDataRow - 1) + validRows.length;
      const scanCount = scanEndRow - firstDataRow + 1;
      const range = sheet.getRange(firstDataRow, 1, scanCount, SALES_LOG_HEADERS.length);
      const values = range.getValues();
      const formulas = range.getFormulas();
      const emptyRows = [];

      for (let offset = 0; offset < scanCount && emptyRows.length < validRows.length; offset++) {
        const isEmpty = values[offset].every((value, column) =>
          (value === "" || value === null) && !formulas[offset][column]
        );
        if (isEmpty) emptyRows.push(firstDataRow + offset);
      }

      // Write each item to its own first available empty row. Never overwrite
      // manual data, even when the sheet contains gaps between populated rows.
      validRows.forEach(function(row, index) {
        sheet.getRange(emptyRows[index], 1, 1, SALES_LOG_HEADERS.length).setValues([row]);
      });

      return json_({ ok: true, duplicate: false, appended: validRows.length });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    return json_({ ok: false, error: String(error && error.message || "internal-error") });
  }
}

function safeCell_(value) {
  const text = String(value == null ? "" : value);
  const first = text.charAt(0);
  return first === "=" || first === "+" || first === "-" || first === "@" ? "'" + text : text;
}

function formatSalesDate_(iso) {
  const date = new Date(iso);
  if (isNaN(date.getTime())) throw new Error("invalid-delivered-date");
  return Utilities.formatDate(date, "Asia/Dhaka", "dd-MMM-yyyy");
}

function hex_(bytes) {
  return bytes.map(function(byte) {
    const value = (byte < 0 ? byte + 256 : byte).toString(16);
    return value.length === 1 ? "0" + value : value;
  }).join("");
}

function constantTimeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}
