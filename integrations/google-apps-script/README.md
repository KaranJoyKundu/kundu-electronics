# Google Sheets Sales Log automation

This integration appends one row per order item only after an order's fulfilment status becomes `delivered`.

## What it changes

- Uses only the **Sales Log** tab in spreadsheet `1OhxLwXlNZZiWjSLo26ZOeGUgVL-BuSKj8OlGFkWJMOs`.
- Validates the exact nine existing headers.
- Scans from row 2 downward and writes each item into the first row where **all nine cells A:I are genuinely empty**.
- Preserves every manual entry and formula; a row containing any value or formula is skipped, even if the formula displays a blank.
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
5. Deploy → **Manage deployments** → edit the existing Web App deployment, select **New version**, and deploy. This updates the existing deployment URL. (If creating a new deployment instead, use its new `/exec` URL in Vercel.)
   - Execute as: **Me** (the spreadsheet owner).
   - Who has access: **Anyone**. This endpoint is protected by HMAC authentication; do not publish the secret.
6. Use the deployed URL ending in `/exec`. The URL supplied for the current deployment is:
   `https://script.google.com/macros/s/AKfycbwaqTqw9UX3BBpf8toYN0KX0OAgFkN67UFyNoFex5bwMajPIpeQoTKHWKyeLGM-e7ow/exec`

## Vercel environment variables

In the Kundu Electronics Vercel project, open **Settings → Environment Variables** and add:

- **Key:** `GOOGLE_SHEETS_SALES_LOG_WEBHOOK_URL`
  **Value:** `https://script.google.com/macros/s/AKfycbwaqTqw9UX3BBpf8toYN0KX0OAgFkN67UFyNoFex5bwMajPIpeQoTKHWKyeLGM-e7ow/exec`
- **Key:** `GOOGLE_SHEETS_SALES_LOG_WEBHOOK_SECRET`
  **Value:** the exact same 64-character secret saved as the Apps Script `SALES_LOG_HMAC_SECRET`.

Set both for **Production** (and Preview if testing a preview deployment). Both variables are server-only. Never prefix them with `NEXT_PUBLIC_`, commit the secret, or paste it into GitHub. The deployment ID in the URL is not a separate Vercel variable.

## Verification

After updating the Apps Script deployment and setting both Vercel variables, redeploy the Vercel project so the production functions receive them. Deliver a small test order through the normal admin fulfilment workflow. Each item should fill the first completely empty A:I row, scanning from row 2; rows containing your own entries remain untouched. Re-triggering Delivered for the same order must return a duplicate result and write nothing.

If the webhook is not configured yet, order delivery still succeeds; the server logs a non-sensitive failure code. Repeating the delivered action after configuration retries the sync.
