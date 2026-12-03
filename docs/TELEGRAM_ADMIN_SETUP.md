# Telegram owner order controls

The Telegram bot can manage order state only from the owner's configured private Telegram chat.

## Required Vercel environment variables

Set these for Production (and Preview if you test there):

- `TELEGRAM_BOT_TOKEN`: token from BotFather.
- `TELEGRAM_CHAT_ID`: the owner's private numeric Telegram chat ID (not the bot ID).
- `TELEGRAM_WEBHOOK_SECRET`: a private random value of at least 32 characters. Generate locally with `openssl rand -hex 32`.

Keep all three server-only. Never add them to `NEXT_PUBLIC_*`, source code, GitHub, or browser settings.

## Register the webhook

After deploying this branch and setting the variables, run this locally in PowerShell (replace the URL and use the same secret stored in Vercel):

```powershell
$botToken = "YOUR_TELEGRAM_BOT_TOKEN"
$secret = "YOUR_TELEGRAM_WEBHOOK_SECRET"
$site = "https://kundu-electronics.vercel.app"
$body = @{
  url = "$site/api/telegram/webhook"
  secret_token = $secret
  allowed_updates = '["callback_query"]'
}
Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot$botToken/setWebhook" -Body $body
```

Telegram should return `ok: true`. Check webhook health with:

```powershell
Invoke-RestMethod -Uri "https://api.telegram.org/bot$botToken/getWebhookInfo"
```

## Available order actions

- Confirm physical stock or mark the order unfulfillable.
- Accept a COD order.
- Verify or reject a bKash/Nagad payment submission.
- Advance delivery in order: processing → packed → shipped → delivered.
- Record COD collection after delivery.

Payment verification must only be pressed after checking the actual receiving bKash/Nagad account. A customer-provided transaction ID is not proof by itself. Every callback is checked against the configured Telegram secret, sender ID, private chat ID, and the existing database transition rules. The service-role key and bot token remain server-only.

## Owner-only admin access

Only the two owner email accounts associated with this repository can request admin sign-in links, and the matching Supabase profile must have the `admin` role. Staff profiles and public sign-up do not grant access. Keep at least one owner account provisioned in `public.admin_profiles`.
