"use client";

import { useState } from "react";

export function TelegramTestButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [webhookMessage, setWebhookMessage] = useState("");
  const [webhookFailed, setWebhookFailed] = useState(false);

  async function sendTest() {
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const response = await fetch("/shop/api/admin/telegram-test", { method: "POST", headers: { Accept: "application/json" } });
      const result = await response.json() as { ok?: boolean; error?: string; failureCode?: string; failureDetail?: string };
      if (response.ok && result.ok) setMessage("Test message sent. Check the configured Telegram chat.");
      else {
        const code = result.failureCode ?? "unknown";
        const detail = code === "http-401" ? "The bot token was rejected. Check the server-side TELEGRAM_BOT_TOKEN for this deployment." :
          code === "http-400" || code === "telegram-400" ? "Telegram rejected the chat. Check TELEGRAM_CHAT_ID, add the bot to the chat, and send /start to the bot first." :
          code === "network-or-timeout" ? "The server could not reach Telegram before timeout." : code;
        setMessage((result.error ? result.error + " " : "") + detail + (result.failureDetail ? " Telegram says: " + result.failureDetail : "")); setFailed(true);
      }
    } catch { setMessage("Could not reach the test endpoint. Check this deployment and its server logs."); setFailed(true); }
    finally { setBusy(false); }
  }

  async function configureWebhook() {
    setWebhookBusy(true); setWebhookMessage(""); setWebhookFailed(false);
    try {
      const response = await fetch("/shop/api/admin/telegram-webhook", { method: "POST", headers: { Accept: "application/json" } });
      const result = await response.json() as { ok?: boolean; message?: string; error?: string };
      if (response.ok && result.ok) setWebhookMessage(result.message ?? "Telegram webhook configured.");
      else { setWebhookMessage(result.error ?? "Telegram webhook could not be configured."); setWebhookFailed(true); }
    } catch { setWebhookMessage("Could not reach the webhook setup endpoint."); setWebhookFailed(true); }
    finally { setWebhookBusy(false); }
  }

  return <div className="telegram-test-control">
    <div className="admin-inline-form">
      <button type="button" className="button button-small" disabled={webhookBusy} onClick={() => void configureWebhook()}>{webhookBusy ? "Configuring…" : "Configure commands + order buttons"}</button>
      <button type="button" className="button button-small button-secondary" disabled={busy} onClick={() => void sendTest()}>{busy ? "Sending test…" : "Send test Telegram message"}</button>
    </div>
    {webhookMessage ? <p role="status" className={webhookFailed ? "admin-result-error" : "admin-result-success"}>{webhookMessage}</p> : null}
    {message ? <p role="status" className={failed ? "admin-result-error" : "admin-result-success"}>{message}</p> : null}
  </div>;
}
