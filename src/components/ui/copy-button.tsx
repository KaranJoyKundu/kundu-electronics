"use client";

import { useState, type ReactNode } from "react";
import { CopyIcon } from "@/components/icons";
import { useLanguage } from "@/components/ui/language-provider";
import { useToast } from "@/components/ui/toast";

/** Click-to-copy with a visible confirmation (works for phone numbers, SKUs, links). */
export function CopyButton({ value, label, className = "", children }: { value: string; label?: string; className?: string; children?: ReactNode }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); } finally { document.body.removeChild(area); }
    }
    setDone(true);
    toast(`${t("product.copied")}: ${value}`, { tone: "info", durationMs: 2200 });
    window.setTimeout(() => setDone(false), 1600);
  }
  return (
    <button type="button" className={`copy-button ${done ? "is-done" : ""} ${className}`} onClick={copy} aria-label={label ?? t("common.copy")}>
      {children ?? <CopyIcon />}
      <span className="visually-hidden" role="status">{done ? t("product.copied") : ""}</span>
    </button>
  );
}
