"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { dictionaries, LANG_STORAGE_KEY, type DictKey, type Lang } from "@/lib/i18n/dictionary";

const EVENT = "kundu-lang-change";

function readLang(): Lang {
  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === "bn" ? "bn" : "en";
  } catch {
    return "en";
  }
}
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: DictKey) => string;
  /** Digits follow the active language (Bangla digits in Bangla mode). */
  num: (value: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as Lang);
  const setLang = useCallback((next: Lang) => {
    try { window.localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* storage unavailable */ }
    document.documentElement.lang = next;
    window.dispatchEvent(new Event(EVENT));
  }, []);
  const value = useMemo<LanguageContextValue>(() => {
    const dict = dictionaries[lang];
    const formatter = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-BD");
    return { lang, setLang, t: (key) => dict[key] ?? dictionaries.en[key], num: (n) => formatter.format(n) };
  }, [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

const fallback: LanguageContextValue = {
  lang: "en",
  setLang: () => undefined,
  t: (key) => dictionaries.en[key],
  num: (n) => String(n),
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext) ?? fallback;
}

/** Translated text usable from server components: <T k="nav.shop" />. */
export function T({ k }: { k: DictKey }) {
  return <>{useLanguage().t(k)}</>;
}
