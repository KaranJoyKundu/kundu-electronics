"use client";

import { useState } from "react";

export function TelegramTestButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function sendTest() {
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const response = await fetch("/api/admin/telegram-test", { method: "POST", headers: { Accept: "application/json" } });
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

  return <div className="telegram-test-control"><button type="button" className="button button-small" disabled={busy} onClick={() => void sendTest()}>{busy ? "Sending test…" : "Send test Telegram message"}</button>{message ? <p role="status" className={failed ? "admin-result-error" : "admin-result-success"}>{message}</p> : null}</div>;
}
