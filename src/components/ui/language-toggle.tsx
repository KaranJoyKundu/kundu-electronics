"use client";

import { useLanguage } from "@/components/ui/language-provider";

export function LanguageToggle() {
  const { lang, setLang, t } = useLanguage();
  const next = lang === "en" ? "bn" : "en";
  return (
    <button type="button" className="lang-toggle" onClick={() => setLang(next)} aria-label={lang === "en" ? "Switch to Bangla" : "Switch to English"} lang={next} title={t("lang.label")}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.500 2.700 3.800 5.700 3.800 9S14.500 18.300 12 21c-2.500-2.700-3.800-5.700-3.800-9S9.500 5.700 12 3Z" /></svg>
      <span>{t("lang.toggle")}</span>
    </button>
  );
}
