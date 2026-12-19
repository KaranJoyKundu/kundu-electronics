"use client";

import { useSyncExternalStore } from "react";
import { useLanguage } from "@/components/ui/language-provider";

type Theme = "light" | "dark";
const CHANGE_EVENT = "kundu-theme-change";
function getThemeSnapshot(): Theme {
  // Dark is the default theme; only an explicit "light" choice switches it off.
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}
function getServerThemeSnapshot(): Theme { return "dark"; }
function subscribeTheme(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}
function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  window.localStorage.setItem("kundu-theme", theme);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);
  const { t } = useLanguage();
  const isDark = theme === "dark";
  function toggleTheme() { applyTheme(isDark ? "light" : "dark"); }

  return (
    <button className="theme-toggle" type="button" onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"} aria-pressed={isDark}>
      {isDark ? (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
          <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M20.2 15.1A8.4 8.4 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span className="theme-toggle-label">{isDark ? t("theme.dark") : t("theme.light")}</span>
    </button>
  );
}
