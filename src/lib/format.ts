import { business } from "@/config/business";

const moneyFormatter = new Intl.NumberFormat(business.currency.locale, {
  style: "currency",
  currency: business.currency.code,
  maximumFractionDigits: 0,
});

export function formatPriceBdt(amount: number | null): string {
  if (amount === null) return "Price on request";
  if (!Number.isFinite(amount) || amount < 0) return "Price unavailable";
  return moneyFormatter.format(amount).replace("BDT", business.currency.symbol).replace(/\s+/g, "");
}

/** Price formatted for the active language: Bangla digits when lang is "bn". */
export function formatPriceLocalised(amount: number | null, lang: "en" | "bn"): string {
  if (amount === null) return lang === "bn" ? "মূল্য জানতে যোগাযোগ করুন" : "Price on request";
  if (!Number.isFinite(amount) || amount < 0) return lang === "bn" ? "মূল্য পাওয়া যায়নি" : "Price unavailable";
  if (lang === "en") return formatPriceBdt(amount);
  return business.currency.symbol + new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 0 }).format(amount);
}

export function discountPercent(previous: number, current: number): number {
  if (!(previous > 0) || current >= previous) return 0;
  return Math.round((1 - current / previous) * 100);
}
