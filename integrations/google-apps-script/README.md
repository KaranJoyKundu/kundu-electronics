# Google Sheets Sales Log automation

This integration appends one row per order item only after an order's fulfilment status becomes `delivered`.

## What it changes

- Uses only the **Sales Log** tab in spreadsheet `1OhxLwXlNZZiWjSLo26ZOeGUgVL-BuSKj8OlGFkWJMOs`.
- Validates the exact nine existing headers.
- Preserves rows 1–5 and appends from row 6 onward.
- Writes one row per product, with the same invoice reference for all items in an order.
- Uses the invoice reference as an idempotency key, protected by a script lock.
- Never writes supplier/buying costs, phone numbers, email addresses, or delivery addresses.
- Does not alter any other worksheet, database schema, authentication, or checkout flow.

## One-time setup (spreadsheet owner)

1. Open the target spreadsheet and choose **Extensions → Apps Script**.
2. Replace the editor contents with `SalesLog.gs` from this folder and save.
3. In **Project Settings → Script Properties**, add:
   - `SALES_LOG_SPREADSHEET_ID` = `1OhxLwXlNZZiWjSLo26ZOeGUgVL-BuSKj8OlGFkWJMOs`
   - `SALES_LOG_HMAC_SECRET` = a fresh random secret of at least 32 characters (64 hex characters recommended).
3. Generate a 64-character secret in Windows PowerShell 5.1 and keep it private:\n\n   ```powershell\n   $bytes = New-Object byte[] 32\n   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)\n   $secret = -join ($bytes | ForEach-Object { $_.ToString("x2") })\n   $secret | Set-Clipboard\n   $secret\n   ```\n\n   Paste that same value into `SALES_LOG_HMAC_SECRET` in Apps Script Script Properties and the Vercel environment variable below. Do not commit it.\n4. Deploy → **New deployment** → type **Web app**.
   - Execute as: **Me** (the spreadsheet owner).
   - Who has access: **Anyone**. This endpoint is protected by HMAC authentication; do not publish the secret.
5. Copy the deployed URL ending in `/exec`.

## Vercel environment variables

Add these to the Kundu Electronics Vercel project for **Production** (and Preview if testing a preview deployment):

- `GOOGLE_SHEETS_SALES_LOG_WEBHOOK_URL` = deployed Apps Script `/exec` URL
- `GOOGLE_SHEETS_SALES_LOG_WEBHOOK_SECRET` = the exact same 64-character secret

Both variables are server-only. Never prefix them with `NEXT_PUBLIC_`, commit the secret, or paste it into GitHub.

## Verification

Deliver a small test order through the normal admin fulfilment workflow. Once the status changes to `delivered`, each item should append as a separate row. Re-triggering the delivered action for the same order must return a duplicate result and append nothing. Confirm rows 1–5 and all other tabs remain unchanged.

If the webhook is not configured yet, order delivery still succeeds; the server logs a non-sensitive failure code. Repeating the delivered action after configuration retries the sync.
