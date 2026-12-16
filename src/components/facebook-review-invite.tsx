"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const FACEBOOK_PAGE = "https://www.facebook.com/KunduElectronicsBD";
const DISMISS_KEY = "kundu-facebook-invite-dismissed-until";
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

export function FacebookReviewInvite() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Defer the visibility reset to a timer callback to avoid a synchronous
    // state update during the effect. This also hides the invite on route changes.
    const reset = window.setTimeout(() => setVisible(false), 0);
    if (pathname.startsWith("/admin") || pathname.startsWith("/shop/cart") || pathname.startsWith("/orders") || pathname.startsWith("/shop/account")) {
      return () => window.clearTimeout(reset);
    }
    let dismissedUntil = 0;
    try { dismissedUntil = Number(window.localStorage.getItem(DISMISS_KEY)) || 0; } catch { /* Storage can be unavailable. */ }
    if (dismissedUntil > Date.now()) return () => window.clearTimeout(reset);
    const timeout = window.setTimeout(() => setVisible(true), 90_000);
    return () => {
      window.clearTimeout(reset);
      window.clearTimeout(timeout);
    };
  }, [pathname]);

  function dismiss() {
    try { window.localStorage.setItem(DISMISS_KEY, String(Date.now() + THIRTY_DAYS)); } catch { /* The invitation still closes for this page view. */ }
    setVisible(false);
  }

  if (!visible) return null;
  return (
    <aside className="facebook-review-invite" aria-label="Facebook page invitation">
      <div className="facebook-review-invite-copy">
        <span className="section-kicker">ENJOYING THE STORE?</span>
        <strong>Help other builders find Kundu Electronics.</strong>
        <p>Visit our Facebook page if you would like to rate or recommend the shop.</p>
      </div>
      <div className="facebook-review-invite-actions">
        <a href={FACEBOOK_PAGE} target="_blank" rel="noopener noreferrer" onClick={dismiss}>Yes, visit Facebook ↗</a>
        <button type="button" onClick={dismiss}>Not now</button>
      </div>
      <button type="button" className="facebook-review-invite-close" aria-label="Dismiss Facebook invitation" onClick={dismiss}>×</button>
    </aside>
  );
}
