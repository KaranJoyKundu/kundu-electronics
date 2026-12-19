import type { ProductAvailability } from "@/lib/catalog/types";

export const availabilityLabels: Record<string, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  availability_on_request: "Ask about availability",
  backorder: "Backorder",
  build_to_order: "Pre-order, next drop 7 to 14 days",
  discontinued: "Discontinued",
  unknown: "Availability to confirm",
};

interface Orderable { availability: ProductAvailability | string; orderable?: boolean }

export function isPreorder(product: Orderable): boolean {
  return product.availability === "build_to_order" || (product.orderable === true && product.availability === "out_of_stock");
}

export function canOrderFromTile(product: Orderable): boolean {
  return product.orderable === true || product.availability === "in_stock" || product.availability === "low_stock" || product.availability === "build_to_order";
}

/** Tone used by the stock pill: ok, warn, bad or neutral. */
export function stockTone(availability: string): "ok" | "warn" | "bad" | "neutral" {
  if (availability === "in_stock") return "ok";
  if (availability === "low_stock" || availability === "build_to_order" || availability === "backorder") return "warn";
  if (availability === "out_of_stock" || availability === "discontinued") return "bad";
  return "neutral";
}

const NEW_WINDOW_DAYS = 21;
export function isNewProduct(updatedAt: string | undefined | null, now = Date.now()): boolean {
  if (!updatedAt) return false;
  const time = Date.parse(updatedAt);
  return Number.isFinite(time) && now - time >= 0 && now - time <= NEW_WINDOW_DAYS * 86_400_000;
}
