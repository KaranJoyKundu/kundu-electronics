import { NextResponse, type NextRequest } from "next/server";
import { getStorePrincipal } from "@/lib/supabase/authz";
import { isAllowedMutationOrigin } from "@/lib/security/request";
import { sendTelegramMessage } from "@/lib/orders/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  if (!isAllowedMutationOrigin(request)) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  const principal = await getStorePrincipal();
  if (!principal || principal.role !== "admin") return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    const failureCode = !token && !chatId ? "missing-bot-token-and-chat-id" : !token ? "missing-bot-token" : "missing-chat-id";
    return NextResponse.json({ error: "Telegram is not configured for this deployment.", failureCode }, { status: 503 });
  }
  const origin = request.nextUrl.origin;
  const message = "✅ <b>Kundu Electronics · Telegram test</b>\n\nThis deployment successfully reached the Telegram Bot API.\n\nDeployment: " + origin + "\nRequested by: " + (principal.email ?? "Store administrator");
  const result = await sendTelegramMessage(token, chatId, message);
  if (!result.ok) return NextResponse.json({ error: "Telegram did not accept the test message.", failureCode: result.failureCode ?? "unknown" }, { status: 502 });
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
