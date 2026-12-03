# Telegram owner order controls

The Telegram bot can manage order state only from the owner's configured private Telegram chat.

## Required Vercel environment variables

Set these for Production (and Preview if you test there):

- `TELEGRAM_BOT_TOKEN`: token from BotFather.
- `TELEGRAM_CHAT_ID`: the owner's private numeric Telegram chat ID (not the bot ID).
- `TELEGRAM_WEBHOOK_SECRET`: a private random value of at least 32 characters. Generate locally with `openssl rand -hex 32`.

Keep all three server-only. Never add them to `NEXT_PUBLIC_*`, source code, GitHub, or browser settings.

## Register the webhook

After deployment, sign in at `/admin`, open **Store settings → Telegram order notifications**, and press **Configure order buttons**. The owner-only server endpoint registers the webhook with Telegram using the secret already stored in Vercel. Then press **Send test Telegram message**. The bot token and webhook secret never leave the server.

## Available order actions

Every new order notification includes **Mark as reviewed**, **Open admin order**, and a WhatsApp **Message customer** shortcut when the phone number is valid. Mark as reviewed removes the acknowledgement button and confirms in Telegram that the owner has seen the notification; it does not alter payment, stock, fulfilment or order status.

The notification also includes the legal state actions for the current order:
- Confirm physical stock or mark the order unfulfillable.
- Accept a COD order.
- Verify or reject a bKash/Nagad payment submission.
- Advance delivery one step at a time: processing → packed → shipped → delivered. Both the Telegram bot and admin console show only the next permitted step.
- Record COD collection after delivery.
- Cancel an eligible order only after a second confirmation; cancellation releases reserved stock. Cancellation controls disappear once an order has been confirmed or payment verification has begun.

Payment verification must only be pressed after checking the actual receiving bKash/Nagad account. A customer-provided transaction ID is not proof by itself. Every callback is checked against the configured Telegram secret, sender ID, private chat ID, and the existing database transition rules. Repeated or stale buttons are checked against the latest order/payment state: an already-completed action is treated as a no-op, and an outdated action returns the current state rather than repeating an invalid database transition. After a callback, the bot rebuilds the message and keyboard from the current database record. The notification ledger stores Telegram's message ID so admin-console changes can edit the same Telegram order message; if Telegram cannot edit it, the old keyboard is removed where possible and a fresh status message is sent. A Telegram sync failure never rolls back a saved order action and is reported separately in the admin page. The service-role key and bot token remain server-only.

## Owner-only admin access

Only `kjkundu2006@gmail.com` is authorized to request admin sign-in links, and the matching Supabase profile must have the `admin` role. Other customer/student accounts and public sign-up do not grant access. Keep this owner account provisioned in `public.admin_profiles`.
