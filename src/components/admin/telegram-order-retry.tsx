"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  orderId: string;
  status: "sent" | "failed" | "sending" | "not_attempted";
  failureCode?: string | null;
};

function explainFailure(code?: string | null): string {
  if (!code) return "Delivery failed. Retry the notification.";
  if (code === "telegram-not-configured") return "Telegram bot settings are missing from this deployment. Check the bot token and private chat ID.";
  if (code === "server-database-unavailable") return "The server could not connect to the order database.";
  if (code === "order-snapshot-unavailable") return "The latest order details could not be loaded. Refresh and retry.";
  if (code === "notification-ledger-update-failed") return "Telegram received the message, but the delivery record could not be updated. Refresh the order before retrying.";
  if (code === "missing-bot-token-and-chat-id") return "This order’s first alert ran before Production Telegram was configured. Retry it now.";
  if (code === "missing-bot-token") return "The Telegram bot token is missing from this deployment.";
  if (code === "missing-chat-id") return "The Telegram chat ID is missing from this deployment.";
  if (code === "http-401" || code === "telegram-401") return "Telegram rejected the bot token. Update the server-side token in Vercel.";
  if (code === "http-403") return "Telegram rejected the destination: the configured chat ID is another bot. Use your personal Telegram chat ID or a group ID where this bot has been added.";
  if (code === "http-400" || code === "telegram-400") return "Telegram rejected the chat. Check the chat ID and make sure the bot has been started or added to the group.";
  if (code === "network-or-timeout") return "The server could not reach Telegram before the request timed out.";
  return `Telegram delivery failed (${code}). Retry or check the bot configuration.`;
}

export function TelegramOrderRetry({ orderId, status: initialStatus, failureCode }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function retry() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/shop/api/admin/orders/${orderId}/telegram-retry`, {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const result = await response.json() as { ok?: boolean; status?: string; error?: string; failureCode?: string; failureDetail?: string };
      if (response.ok && result.ok) {
        setStatus("sent");
        setMessage("Delivered to Telegram.");
        router.refresh();
      } else {
        setStatus(result.status === "sending" ? "sending" : "failed");
        setMessage(result.failureDetail ? `${explainFailure(result.failureCode)} ${result.failureDetail}` : result.failureCode ? explainFailure(result.failureCode) : result.error ?? "Notification could not be sent.");
        router.refresh();
      }
    } catch {
      setMessage("Could not reach the retry endpoint. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="telegram-order-control">
      <div className="telegram-order-state">
        <span className={status === "sent" ? "telegram-status telegram-status-sent" : status === "sending" ? "telegram-status telegram-status-pending" : "telegram-status telegram-status-failed"}>
          {status === "sent" ? "Sent" : status === "sending" ? "Sending" : status === "not_attempted" ? "Not sent yet" : "Failed"}
        </span>
        {status !== "sent" && status !== "sending" ? <span className="telegram-order-failure">{message || explainFailure(failureCode)}</span> : null}
        {message && (status === "sent" || status === "sending") ? <span className="telegram-order-feedback" role="status">{message}</span> : null}
      </div>
      {status !== "sent" ? (
        <button type="button" className="button button-small button-secondary" disabled={busy || status === "sending"} onClick={() => void retry()}>
          {busy ? "Sending…" : status === "sending" ? "Notification in progress" : "Retry Telegram notification"}
        </button>
      ) : null}
    </div>
  );
}
