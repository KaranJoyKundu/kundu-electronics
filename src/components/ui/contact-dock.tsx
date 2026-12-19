"use client";

import { usePathname } from "next/navigation";
import { PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { useLanguage } from "@/components/ui/language-provider";
import { business } from "@/config/business";

/** Floating WhatsApp and call buttons. Shown on desktop only (see CSS) so the phone layout is untouched. */
export function ContactDock() {
  const { t } = useLanguage();
  const pathname = usePathname();
  if (pathname.startsWith("/shop/admin") || pathname.startsWith("/shop/checkout") || pathname.startsWith("/shop/cart")) return null;
  return (
    <div className="contact-dock" aria-label="Quick contact">
      <a className="contact-dock-btn contact-dock-wa" href={`${business.contact.whatsappUrl}?text=${encodeURIComponent("Hello Kundu Electronics, I would like to order a component.")}`} target="_blank" rel="noopener noreferrer" aria-label={`${t("common.whatsapp")}: ${business.contact.publicPhoneDisplay}`}>
        <WhatsAppIcon /><span>{t("common.whatsapp")}</span>
      </a>
      <a className="contact-dock-btn contact-dock-call" href={`tel:${business.contact.publicPhone}`} aria-label={`${t("common.call")}: ${business.contact.publicPhoneDisplay}`}>
        <PhoneIcon /><span>{t("common.call")}</span>
      </a>
    </div>
  );
}
