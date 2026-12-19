"use client";

import { useEffect, useState } from "react";
import { business } from "@/config/business";
import { useLanguage } from "@/components/ui/language-provider";

const DISMISS_KEY = "kundu-announcement-dismissed";

export function AnnouncementBar() {
  const { lang } = useLanguage();
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const messages = lang === "bn"
    ? ["খুলনায় ইলেকট্রনিক কম্পোনেন্ট / কুন্ডু ইলেকট্রনিক্স", `সংগ্রহ: ${business.contact.publicAddress.split(",").slice(0, 3).join(",")}`, `প্রশ্ন আছে? হোয়াটসঅ্যাপ করুন ${business.contact.publicPhoneDisplay}`]
    : [`${business.tagline.replace(/\.$/, "")} / ${business.name}`, `Pickup: ${business.contact.publicAddress.split(",").slice(0, 3).join(",")}`, `Questions? WhatsApp ${business.contact.publicPhoneDisplay}`];

  useEffect(() => {
    const id = window.setTimeout(() => {
      try { if (window.sessionStorage.getItem(DISMISS_KEY) === "1") setDismissed(true); } catch { /* ignore */ }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (dismissed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % 3), 6000);
    return () => window.clearInterval(timer);
  }, [dismissed]);

  if (dismissed) return null;
  return (
    <div className="announcement-bar" role="region" aria-label="Announcements">
      <span className="announcement-dot" aria-hidden="true" />
      <span className="announcement-text" key={index + lang}>{messages[index]}</span>
      <button type="button" className="announcement-close" aria-label="Dismiss announcement" onClick={() => {
        setDismissed(true);
        try { window.sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* ignore */ }
      }}>×</button>
    </div>
  );
}
