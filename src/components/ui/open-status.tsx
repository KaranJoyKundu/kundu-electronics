"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/ui/language-provider";
import { getOpenStatus, type OpenStatus as Status } from "@/lib/open-status";

/** Live open/closed badge. Renders after mount so server and client markup match. */
export function OpenStatusBadge({ className = "" }: { className?: string }) {
  const { t } = useLanguage();
  const [status, setStatus] = useState<Status | null>(null);
  useEffect(() => {
    const update = () => setStatus(getOpenStatus());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  if (!status) return <span className={`open-badge open-badge-pending ${className}`} aria-hidden="true" />;
  return (
    <span className={`open-badge ${status.open ? "is-open" : "is-closed"} ${className}`} role="status">
      <i aria-hidden="true" />
      {status.open ? (status.always ? t("status.247") : t("status.open")) : t("status.closed")}
    </span>
  );
}
