# Google Sheets Sales Log automation

This integration writes one row per order item only after an order's fulfilment status becomes `delivered`.

## What it changes

- Uses only the **Sales Log** tab in spreadsheet `1OhxLwXlNZZiWjSLo26ZOeGUgVL-BuSKj8OlGFkWJMOs`.
- Validates the exact nine existing headers.
- Scans from row 2 and writes only into the first fully empty A:I row(s). Existing manually entered or partially filled rows are skipped, never overwritten. Rows 1 and all existing entries remain untouched.
- Writes one row per product, with the same invoice reference for all items in an order.
- Uses the invoice reference as an idempotency key, protected by a script lock.
- Captures delivered date, invoice reference, product/SKU, quantity, unit selling price, verified payment method, and customer name.
- Never writes supplier/buying costs, phone numbers, email addresses, or delivery addresses.
- Does not alter any other worksheet, database schema, authentication, or checkout flow.

## One-time setup (spreadsheet owner)

1. Open the target spreadsheet and choose **Extensions → Apps Script**.
2. Replace the editor contents with `SalesLog.gs` from this folder and save.
3. Generate a 64-character secret in Windows PowerShell 5.1 and keep it private:

   ```powershell
   $bytes = New-Object byte[] 32
   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   $secret = -join ($bytes | ForEach-Object { $_.ToString("x2") })
   $secret | Set-Clipboard
   $secret
   ```

4. In **Project Settings → Script Properties**, add:
   - `SALES_LOG_SPREADSHEET_ID` = `1OhxLwXlNZZiWjSLo26ZOeGUgVL-BuSKj8OlGFkWJMOs`
   - `SALES_LOG_HMAC_SECRET` = the 64-character secret generated in step 3.
5. Deploy → **Manage deployments** → edit the existing Web App deployment (or create a new Web App deployment).
   - Execute as: **Me** (the spreadsheet owner).
   - Who has access: **Anyone**. The endpoint is protected by HMAC authentication; do not publish the secret.
   - Select **New version** and deploy. Copy the deployed URL ending in `/exec`.

## Vercel environment variables

In the Kundu Electronics Vercel project, set these for **Production** (and Preview if testing preview deployments):

- `GOOGLE_SHEETS_SALES_LOG_WEBHOOK_URL` = deployed Apps Script `/exec` URL
- `GOOGLE_SHEETS_SALES_LOG_WEBHOOK_SECRET` = the exact same 64-character secret

Both variables are server-only. Never prefix them with `NEXT_PUBLIC_`, commit the secret, or paste it into GitHub.

## Verification

Deliver a small test order through the normal admin fulfilment workflow. Once the status changes to `delivered`, each item should be written into the earliest completely empty A:I row. Re-triggering the delivered action for the same order must return a duplicate result and write nothing. Confirm all manually entered rows and all other tabs remain unchanged.

If the webhook is not configured yet, order delivery still succeeds; the server logs a non-sensitive failure code. Repeating the delivered action after configuration retries the sync.
