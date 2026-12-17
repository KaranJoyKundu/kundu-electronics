import { NextResponse, type NextRequest } from "next/server";
import { getStorePrincipal } from "@/lib/supabase/authz";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const configuredOrigin = siteUrl ? new URL(siteUrl).origin : null;
  const requestOrigin = request.headers.get("origin");
  const allowedOrigins = new Set([request.nextUrl.origin, configuredOrigin].filter((value): value is string => Boolean(value)));
  if (!requestOrigin || !allowedOrigins.has(requestOrigin)) {
    return NextResponse.json({ error: "Request origin rejected." }, { status: 403 });
  }

  const principal = await getStorePrincipal();
  if (!principal || principal.role !== "admin") {
    return NextResponse.json({ error: "Owner administrator access required." }, { status: 403 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !secret || secret.length < 32 || !chatId) {
    return NextResponse.json({ error: "Configure TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID and TELEGRAM_WEBHOOK_SECRET in Vercel first." }, { status: 503 });
  }

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: "https://kundu.tech/api/telegram/webhook",
        secret_token: secret,
        allowed_updates: ["message", "callback_query"],
        drop_pending_updates: false,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    const result = await response.json() as { ok?: boolean; description?: string };
    if (!response.ok || !result.ok) {
      return NextResponse.json({ error: result.description ?? "Telegram rejected the webhook configuration." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, message: "Telegram webhook configured. Owner commands and order buttons are ready." }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not reach Telegram to configure the webhook." }, { status: 502 });
  }
}
