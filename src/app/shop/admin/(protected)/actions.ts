"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getStorePrincipal } from "@/lib/supabase/authz";
import { parseHmacSecret } from "@/lib/checkout/security";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifiedProductImageExtension } from "@/lib/security/image-signature";
import { syncTelegramOrderNotification } from "@/lib/orders/telegram-sync";
import { syncDeliveredOrderToSalesLog } from "@/lib/orders/sales-log-sync";

const CATALOGUE_STATUSES = new Set(["draft", "review", "published", "archived"]);
const AVAILABILITY = new Set([
  "unknown", "in_stock", "low_stock", "out_of_stock", "availability_on_request",
  "backorder", "discontinued", "build_to_order",
]);
const TRACKING_MODES = new Set(["unknown", "tracked", "untracked"]);
const FULFILMENT = new Set(["processing", "packed", "shipped", "delivered"]);
const NEXT_FULFILMENT: Record<string, string> = {
  unfulfilled: "processing",
  processing: "packed",
  packed: "shipped",
  shipped: "delivered",
};

function text(form: FormData, key: string, max: number): string | null {
  const raw = form.get(key);
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  return value.length <= max ? value : null;
}

function optionalText(form: FormData, key: string, max: number): string | null | undefined {
  const raw = form.get(key);
  if (raw === null || raw === "") return null;
  if (typeof raw !== "string") return undefined;
  const value = raw.trim();
  return value.length <= max ? (value || null) : undefined;
}

function integer(form: FormData, key: string, min: number, max: number): number | null {
  const value = text(form, key, 30);
  if (!value || !/^-?\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max ? parsed : null;
}

async function requireStaff() {
  const principal = await getStorePrincipal();
  if (!principal) redirect("/shop/admin/login");
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/shop/admin/login?reason=not-configured");
  return { principal, supabase };
}

function scheduleTelegramOrderSync(orderId: string) {
  after(async () => {
    const result = await syncTelegramOrderNotification(orderId);
    if (!result.ok) {
      console.error("Admin order action saved, but Telegram notification sync failed.", {
        orderId,
        failureCode: result.failureCode ?? "unknown",
      });
    }
  });
}

function scheduleSalesLogSync(orderId: string) {
  after(async () => {
    const result = await syncDeliveredOrderToSalesLog(orderId);
    if (!result.ok) {
      console.error("Delivered order saved, but Sales Log sync failed.", {
        orderId,
        failureCode: result.failureCode ?? "unknown",
      });
    }
  });
}

function finish(path: string, result = "saved"): never {
  revalidatePath(path);
  revalidatePath("/shop");
  revalidatePath("/shop");
  redirect(`${path}?result=${result}`);
}

export async function uploadProductImage(form: FormData) {
  const { supabase } = await requireStaff();
  const productId = text(form, "productId", 36);
  const altText = text(form, "altText", 300);
  const sortOrder = integer(form, "sortOrder", -100_000, 100_000) ?? 0;
  const file = form.get("image");
  if (!productId || !altText || !(file instanceof File) || file.size < 12 || file.size > 8 * 1024 * 1024) {
    finish("/shop/admin/products", "image-invalid");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const extension = verifiedProductImageExtension(file.type, bytes);
  if (!extension) finish("/shop/admin/products", "image-invalid");

  const { data: product, error: productError } = await supabase.from("products").select("id").eq("id", productId).maybeSingle();
  if (productError || !product) finish("/shop/admin/products", "image-failed");
  const { data: existing, error: imageReadError } = await supabase.from("product_images").select("id").eq("product_id", productId).limit(1);
  if (imageReadError) finish("/shop/admin/products", "image-failed");

  const storagePath = `${productId}/${randomUUID()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("product-images").upload(storagePath, bytes, {
    contentType: file.type, cacheControl: "3600", upsert: false,
  });
  if (uploadError) finish("/shop/admin/products", "image-failed");

  const { error: rowError } = await supabase.from("product_images").insert({
    product_id: productId, storage_path: storagePath, alt_text: altText,
    sort_order: sortOrder, is_primary: (existing ?? []).length === 0,
  });
  if (rowError) {
    await supabase.storage.from("product-images").remove([storagePath]);
    finish("/shop/admin/products", "image-failed");
  }
  revalidatePath(`/shop/admin/products/${productId}/images`);
  revalidatePath("/shop");
  revalidatePath("/shop");
  redirect(`/shop/admin/products/${productId}/images?result=image-saved`);
}

export async function createProduct(form: FormData) {
  const { supabase } = await requireStaff();
  const name = text(form, "name", 180);
  const slug = text(form, "slug", 180);
  const sku = optionalText(form, "sku", 100);
  const categoryId = optionalText(form, "categoryId", 36);
  const brand = optionalText(form, "brand", 120);
  const shortDescription = optionalText(form, "shortDescription", 300);
  const description = optionalText(form, "description", 5000);
  const priceRaw = text(form, "priceBdt", 20);
  const compareRaw = text(form, "compareAtPriceBdt", 20);
  const compareAtPrice = compareRaw === null || compareRaw === "" ? null : integer(form, "compareAtPriceBdt", 2, 1_000_000_000);
  const status = text(form, "status", 20);
  const availability = text(form, "availability", 40);
  const price = priceRaw === null || priceRaw === "" ? null : integer(form, "priceBdt", 1, 1_000_000_000);

  if (!name || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    || sku === undefined || categoryId === undefined || brand === undefined || shortDescription === undefined
    || description === undefined || (priceRaw !== null && priceRaw !== "" && price === null)
    || (compareRaw !== null && compareRaw !== "" && (compareAtPrice === null || price === null || compareAtPrice <= price))
    || !status || !CATALOGUE_STATUSES.has(status) || !availability || !AVAILABILITY.has(availability)) {
    finish("/shop/admin/products", "invalid");
  }
  if (status === "published" && (!categoryId || price === null)) finish("/shop/admin/products", "needs-review");

  const { error } = await supabase.from("products").insert({
    name, slug, sku, category_id: categoryId, brand, short_description: shortDescription,
    description, price_bdt: price, compare_at_price_bdt: compareAtPrice, status, public_availability: availability,
    orderable: form.get("orderable") === "on" && availability !== "unknown" && availability !== "discontinued",
  });
  if (error) finish("/shop/admin/products", "save-failed");
  finish("/shop/admin/products");
}

export async function updateProduct(form: FormData) {
  const { supabase } = await requireStaff();
  const id = text(form, "id", 36);
  const name = text(form, "name", 180);
  const slug = text(form, "slug", 180);
  const sku = optionalText(form, "sku", 100);
  const categoryId = optionalText(form, "categoryId", 36);
  const brand = optionalText(form, "brand", 120);
  const shortDescription = optionalText(form, "shortDescription", 300);
  const description = optionalText(form, "description", 5000);
  const priceRaw = text(form, "priceBdt", 20);
  const compareRaw = text(form, "compareAtPriceBdt", 20);
  const compareAtPrice = compareRaw === null || compareRaw === "" ? null : integer(form, "compareAtPriceBdt", 2, 1_000_000_000);
  const status = text(form, "status", 20);
  const availability = text(form, "availability", 40);
  const price = priceRaw === null || priceRaw === "" ? null : integer(form, "priceBdt", 1, 1_000_000_000);
  if (!id || !name || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    || sku === undefined || categoryId === undefined || brand === undefined || shortDescription === undefined
    || description === undefined || (priceRaw !== null && priceRaw !== "" && price === null)
    || (compareRaw !== null && compareRaw !== "" && (compareAtPrice === null || price === null || compareAtPrice <= price))
    || !status || !CATALOGUE_STATUSES.has(status) || !availability || !AVAILABILITY.has(availability)) {
    finish("/shop/admin/products", "invalid");
  }
  if (status === "published" && (!categoryId || price === null)) finish("/shop/admin/products", "needs-review");

  const { error } = await supabase.from("products").update({
    name, slug, sku, category_id: categoryId, brand, short_description: shortDescription,
    description, price_bdt: price, compare_at_price_bdt: compareAtPrice, status, public_availability: availability,
    orderable: form.get("orderable") === "on" && availability !== "unknown" && availability !== "discontinued",
  }).eq("id", id);
  if (error) finish("/shop/admin/products", "save-failed");
  finish("/shop/admin/products");
}

function optionValues(form: FormData): Record<string, string> | null {
  const raw = text(form, "optionValues", 2000);
  if (raw === null) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return null; }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const entries = Object.entries(parsed as Record<string, unknown>);
  if (entries.length > 10) return null;
  const clean: Record<string, string> = {};
  for (const [key, value] of entries) {
    const normalizedKey = key.trim();
    if (!normalizedKey || normalizedKey.length > 40 || typeof value !== "string" || !value.trim() || value.trim().length > 100) return null;
    clean[normalizedKey] = value.trim();
  }
  return clean;
}

export async function createProductVariant(form: FormData) {
  const { supabase } = await requireStaff();
  const productId = text(form, "productId", 36);
  const name = text(form, "name", 120);
  const sku = optionalText(form, "sku", 100);
  const rawPrice = text(form, "priceOverrideBdt", 20);
  const price = rawPrice === null || rawPrice === "" ? null : integer(form, "priceOverrideBdt", 1, 1_000_000_000);
  const values = optionValues(form);
  const sortOrder = integer(form, "sortOrder", -100_000, 100_000) ?? 0;
  if (!productId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId)
    || !name || sku === undefined || values === null || (rawPrice !== null && rawPrice !== "" && price === null)) {
    finish("/shop/admin/products", "variant-invalid");
  }
  const { data: product, error: productError } = await supabase.from("products").select("id").eq("id", productId).maybeSingle();
  if (productError || !product) finish("/shop/admin/products", "variant-failed");
  const { error } = await supabase.from("product_variants").insert({
    product_id: productId, name, sku, option_values: values, price_override_bdt: price,
    is_active: form.get("isActive") === "on", sort_order: sortOrder,
  });
  if (error) finish(`/shop/admin/products/${productId}/variants`, "variant-failed");
  revalidatePath(`/shop/admin/products/${productId}/variants`);
  revalidatePath(`/products`);
  revalidatePath("/shop");
  revalidatePath("/shop");
  redirect(`/shop/admin/products/${productId}/variants?result=variant-saved`);
}

export async function updateProductVariant(form: FormData) {
  const { supabase } = await requireStaff();
  const productId = text(form, "productId", 36);
  const variantId = text(form, "variantId", 36);
  const name = text(form, "name", 120);
  const sku = optionalText(form, "sku", 100);
  const rawPrice = text(form, "priceOverrideBdt", 20);
  const price = rawPrice === null || rawPrice === "" ? null : integer(form, "priceOverrideBdt", 1, 1_000_000_000);
  const values = optionValues(form);
  const sortOrder = integer(form, "sortOrder", -100_000, 100_000) ?? 0;
  if (!productId || !variantId || !/^[0-9a-f-]{36}$/i.test(productId) || !/^[0-9a-f-]{36}$/i.test(variantId)
    || !name || sku === undefined || values === null || (rawPrice !== null && rawPrice !== "" && price === null)) {
    finish("/shop/admin/products", "variant-invalid");
  }
  const { error } = await supabase.from("product_variants").update({
    name, sku, option_values: values, price_override_bdt: price,
    is_active: form.get("isActive") === "on", sort_order: sortOrder,
  }).eq("id", variantId).eq("product_id", productId);
  if (error) finish(`/shop/admin/products/${productId}/variants`, "variant-failed");
  revalidatePath(`/shop/admin/products/${productId}/variants`);
  revalidatePath("/shop");
  revalidatePath("/shop");
  redirect(`/shop/admin/products/${productId}/variants?result=variant-saved`);
}

export async function createCategory(form: FormData) {
  const { supabase } = await requireStaff();
  const name = text(form, "name", 120);
  const slug = text(form, "slug", 120);
  const description = optionalText(form, "description", 1000);
  const parentId = optionalText(form, "parentId", 36);
  const sortOrder = integer(form, "sortOrder", -100_000, 100_000);
  const status = text(form, "status", 20);
  if (!name || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    || description === undefined || parentId === undefined || sortOrder === null
    || !status || !CATALOGUE_STATUSES.has(status)) finish("/shop/admin/categories", "invalid");
  const { error } = await supabase.from("categories").insert({
    name, slug, description, parent_id: parentId, sort_order: sortOrder, status,
  });
  if (error) finish("/shop/admin/categories", "save-failed");
  finish("/shop/admin/categories");
}

export async function updateCategory(form: FormData) {
  const { supabase } = await requireStaff();
  const id = text(form, "id", 36);
  const name = text(form, "name", 120);
  const slug = text(form, "slug", 120);
  const description = optionalText(form, "description", 1000);
  const parentId = optionalText(form, "parentId", 36);
  const sortOrder = integer(form, "sortOrder", -100_000, 100_000);
  const status = text(form, "status", 20);
  if (!id || !name || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    || description === undefined || parentId === undefined || parentId === id || sortOrder === null
    || !status || !CATALOGUE_STATUSES.has(status)) finish("/shop/admin/categories", "invalid");
  const { error } = await supabase.from("categories").update({
    name, slug, description, parent_id: parentId, sort_order: sortOrder, status,
  }).eq("id", id);
  if (error) finish("/shop/admin/categories", "save-failed");
  finish("/shop/admin/categories");
}

export async function configureInventory(form: FormData) {
  const { supabase } = await requireStaff();
  const productId = text(form, "productId", 36);
  const mode = text(form, "trackingMode", 20);
  const quantityText = text(form, "quantityOnHand", 30);
  const thresholdText = text(form, "lowStockThreshold", 30);
  const reason = text(form, "reason", 500);
  if (!productId || !mode || !TRACKING_MODES.has(mode) || !reason || reason.length < 3) finish("/shop/admin/inventory", "invalid");
  const quantity = mode === "tracked" ? integer(form, "quantityOnHand", 0, 1_000_000_000) : null;
  const threshold = mode === "tracked" && thresholdText !== null && thresholdText !== ""
    ? integer(form, "lowStockThreshold", 0, 1_000_000_000) : null;
  if (mode === "tracked" && (quantity === null || (thresholdText !== null && thresholdText !== "" && threshold === null))) finish("/shop/admin/inventory", "invalid");
  if (mode !== "tracked" && quantityText !== null && quantityText !== "") finish("/shop/admin/inventory", "invalid");
  const { error } = await supabase.rpc("configure_inventory_tracking", {
    p_product_id: productId, p_tracking_mode: mode, p_quantity_on_hand: quantity,
    p_low_stock_threshold: threshold, p_reason: reason,
  });
  if (error) finish("/shop/admin/inventory", "save-failed");
  finish("/shop/admin/inventory");
}

export async function adjustInventory(form: FormData) {
  const { supabase } = await requireStaff();
  const productId = text(form, "productId", 36);
  const delta = integer(form, "quantityDelta", -1_000_000_000, 1_000_000_000);
  const reason = text(form, "reason", 500);
  if (!productId || delta === null || delta === 0 || !reason || reason.length < 3) finish("/shop/admin/inventory", "invalid");
  const { error } = await supabase.rpc("adjust_inventory", {
    p_product_id: productId, p_quantity_delta: delta, p_reason: reason,
  });
  if (error) finish("/shop/admin/inventory", "save-failed");
  finish("/shop/admin/inventory");
}

export async function confirmOrderStock(form: FormData) {
  const { supabase } = await requireStaff();
  const orderId = text(form, "orderId", 36);
  const available = form.get("available") === "yes";
  const note = text(form, "note", 500);
  if (!orderId || !note || note.length < 3) finish("/shop/admin/orders", "invalid");

  const readState = () => supabase.from("orders").select("order_status,stock_status").eq("id", orderId).maybeSingle();
  const { data: current } = await readState();
  if (!current) finish("/shop/admin/orders", "action-failed");
  const alreadyApplied = available
    ? current.order_status === "awaiting_payment" && ["reserved", "confirmed_untracked"].includes(current.stock_status)
    : current.order_status === "cancelled" && current.stock_status === "unavailable";
  if (alreadyApplied) {
    scheduleTelegramOrderSync(orderId);
    finish("/shop/admin/orders", "saved");
  }

  const { error } = await supabase.rpc("confirm_order_stock", {
    p_order_id: orderId, p_available: available, p_note: note,
  });
  if (error) {
    const { data: after } = await readState();
    const appliedByAnotherRequest = after && (available
      ? after.order_status === "awaiting_payment" && ["reserved", "confirmed_untracked"].includes(after.stock_status)
      : after.order_status === "cancelled" && after.stock_status === "unavailable");
    if (!appliedByAnotherRequest) finish("/shop/admin/orders", "action-failed");
  }
  scheduleTelegramOrderSync(orderId);
  finish("/shop/admin/orders", "saved");
}

export async function cancelOrder(form: FormData) {
  const { supabase } = await requireStaff();
  const orderId = text(form, "orderId", 36);
  const reason = text(form, "reason", 500);
  if (!orderId || !reason || reason.length < 3) finish("/shop/admin/orders", "invalid");
  const readState = () => supabase.from("orders").select("order_status").eq("id", orderId).maybeSingle();
  const { data: current } = await readState();
  if (!current) finish("/shop/admin/orders", "action-failed");
  if (current.order_status === "cancelled") {
    scheduleTelegramOrderSync(orderId);
    finish("/shop/admin/orders", "saved");
  }
  const { error } = await supabase.rpc("cancel_order_and_release_reservations", {
    p_order_id: orderId, p_reason: reason,
  });
  if (error) {
    const { data: after } = await readState();
    if (after?.order_status !== "cancelled") finish("/shop/admin/orders", "action-failed");
  }
  scheduleTelegramOrderSync(orderId);
  finish("/shop/admin/orders", "saved");
}

export async function updateFulfilment(form: FormData) {
  const { supabase } = await requireStaff();
  const orderId = text(form, "orderId", 36);
  const status = text(form, "status", 20);
  const note = optionalText(form, "note", 500);
  if (!orderId || !status || !FULFILMENT.has(status) || note === undefined) finish("/shop/admin/orders", "invalid");

  const readState = () => supabase.from("orders")
    .select("order_status,payment_status,payment_preference,fulfilment_status")
    .eq("id", orderId).maybeSingle();
  const { data: current } = await readState();
  if (!current) finish("/shop/admin/orders", "action-failed");

  if (current.fulfilment_status === status) {
    scheduleTelegramOrderSync(orderId);
    if (status === "delivered") scheduleSalesLogSync(orderId);
    finish("/shop/admin/orders", "saved");
  }
  if (NEXT_FULFILMENT[current.fulfilment_status] !== status) {
    finish("/shop/admin/orders", "invalid-transition");
  }
  const canProgress = current.order_status === "confirmed"
    && (current.payment_status === "verified"
      || (current.payment_preference === "cash_on_delivery" && current.payment_status === "not_submitted"));
  if (!canProgress) finish("/shop/admin/orders", "fulfilment-not-ready");

  const { error } = await supabase.rpc("update_order_fulfilment_status", {
    p_order_id: orderId, p_next_status: status, p_note: note,
  });
  if (error) {
    const { data: after } = await readState();
    if (after?.fulfilment_status !== status) {
      const reason = error.message.toLowerCase();
      if (reason.includes("invalid fulfilment status transition")) finish("/shop/admin/orders", "invalid-transition");
      if (reason.includes("only confirmed paid online") || reason.includes("only confirmed")) {
        finish("/shop/admin/orders", "fulfilment-not-ready");
      }
      finish("/shop/admin/orders", "action-failed");
    }
  }
  scheduleTelegramOrderSync(orderId);
  if (status === "delivered") scheduleSalesLogSync(orderId);
  finish("/shop/admin/orders", "saved");
}

export async function confirmCashOnDeliveryOrder(form: FormData) {
  const { supabase } = await requireStaff();
  const orderId = text(form, "orderId", 36);
  const note = optionalText(form, "note", 500);
  if (!orderId || note === undefined) finish("/shop/admin/orders", "invalid");

  const readState = () => supabase.from("orders")
    .select("order_status,payment_status,payment_preference,stock_status")
    .eq("id", orderId).maybeSingle();
  const { data: current } = await readState();
  if (!current) finish("/shop/admin/orders", "action-failed");
  const alreadyConfirmed = current.order_status === "confirmed"
    && current.payment_preference === "cash_on_delivery" && current.payment_status === "not_submitted";
  if (alreadyConfirmed) {
    scheduleTelegramOrderSync(orderId);
    finish("/shop/admin/orders", "saved");
  }
  const eligible = current.order_status === "awaiting_payment"
    && current.payment_preference === "cash_on_delivery" && current.payment_status === "not_submitted"
    && ["reserved", "confirmed_untracked"].includes(current.stock_status);
  if (!eligible) finish("/shop/admin/orders", "confirmation-not-ready");

  const { error } = await supabase.rpc("confirm_cash_on_delivery_order", {
    p_order_id: orderId, p_note: note,
  });
  if (error) {
    const { data: after } = await readState();
    const appliedByAnotherRequest = after?.order_status === "confirmed"
      && after.payment_preference === "cash_on_delivery" && after.payment_status === "not_submitted";
    if (!appliedByAnotherRequest) finish("/shop/admin/orders", "confirmation-not-ready");
  }
  scheduleTelegramOrderSync(orderId);
  finish("/shop/admin/orders", "saved");
}

export async function markCashOnDeliveryCollected(form: FormData) {
  const { supabase } = await requireStaff();
  const orderId = text(form, "orderId", 36);
  const note = optionalText(form, "note", 500);
  if (!orderId || note === undefined) finish("/shop/admin/orders", "invalid");
  const readState = () => supabase.from("orders")
    .select("order_status,payment_status,payment_preference,fulfilment_status")
    .eq("id", orderId).maybeSingle();
  const { data: current } = await readState();
  if (!current) finish("/shop/admin/orders", "action-failed");
  const alreadyCollected = current.order_status === "confirmed" && current.fulfilment_status === "delivered"
    && current.payment_preference === "cash_on_delivery" && current.payment_status === "verified";
  if (!alreadyCollected) {
    const { error } = await supabase.rpc("mark_cash_on_delivery_collected", {
      p_order_id: orderId, p_note: note,
    });
    if (error) {
      const { data: after } = await readState();
      const collectedByAnotherRequest = after?.order_status === "confirmed" && after.fulfilment_status === "delivered"
        && after.payment_preference === "cash_on_delivery" && after.payment_status === "verified";
      if (!collectedByAnotherRequest) finish("/shop/admin/orders", "action-failed");
    }
  }
  scheduleTelegramOrderSync(orderId);
  finish("/shop/admin/orders", "saved");
}

export async function verifyPayment(form: FormData) {
  const { principal, supabase } = await requireStaff();
  if (principal.role !== "admin") redirect("/shop/admin?reason=admin-only");
  const submissionId = text(form, "submissionId", 36);
  const result = text(form, "result", 20);
  const reason = optionalText(form, "rejectionReason", 500);
  const note = optionalText(form, "note", 500);
  if (!submissionId || (result !== "verified" && result !== "rejected") || reason === undefined || note === undefined
    || (result === "rejected" && (!reason || reason.length < 3))) finish("/shop/admin/payments", "invalid");

  const { data: payment } = await supabase.from("payment_submissions")
    .select("order_id,status").eq("id", submissionId).maybeSingle();
  if (!payment) finish("/shop/admin/payments", "action-failed");
  if (payment.status === result) {
    scheduleTelegramOrderSync(payment.order_id);
    finish("/shop/admin/payments", "saved");
  }
  if (payment.status !== "pending_verification") finish("/shop/admin/payments", "payment-state-changed");

  const { error } = await supabase.rpc("verify_manual_payment", {
    p_submission_id: submissionId, p_result: result, p_rejection_reason: reason, p_note: note,
  });
  if (error) {
    const { data: after } = await supabase.from("payment_submissions")
      .select("status").eq("id", submissionId).maybeSingle();
    if (after?.status !== result) finish("/shop/admin/payments", "action-failed");
  }
  scheduleTelegramOrderSync(payment.order_id);
  finish("/shop/admin/payments", "saved");
}

export async function setCheckoutEnabled(form: FormData) {
  const { principal, supabase } = await requireStaff();
  if (principal.role !== "admin") redirect("/shop/admin?reason=admin-only");
  const enabled = form.get("enabled") === "on";
  if (enabled) {
    if (!parseHmacSecret(process.env.APP_HMAC_SECRET) || !createAdminSupabaseClient()) {
      finish("/shop/admin/settings", "checkout-server-not-ready");
    }
    const [{ data: zones }, { data: methods }] = await Promise.all([
      supabase.from("delivery_zones").select("id").eq("is_enabled", true).not("delivery_charge_bdt", "is", null).limit(1),
      supabase.from("payment_method_settings").select("method").eq("is_enabled", true).not("receiving_number", "is", null).not("customer_instructions", "is", null).limit(1),
    ]);
    if (!zones?.length || !methods?.length) finish("/shop/admin/settings", "checkout-prerequisites");
  }
  const { error } = await supabase.from("store_settings").update({ checkout_enabled: enabled, updated_by: principal.id }).eq("singleton", true);
  if (error) finish("/shop/admin/settings", "save-failed");
  finish("/shop/admin/settings");
}

export async function moderateCustomerReview(form: FormData) {
  const { principal } = await requireStaff();
  const reviewId = text(form, "reviewId", 36);
  const status = text(form, "status", 12);
  if (!reviewId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reviewId)
    || (status !== "approved" && status !== "rejected")) finish("/shop/admin/reviews", "invalid");
  const admin = createAdminSupabaseClient();
  if (!admin) finish("/shop/admin/reviews", "server-not-configured");
  const { data, error } = await admin.from("customer_reviews").update({
    status, moderator_user_id: principal.id, moderated_at: new Date().toISOString(), updated_at: new Date().toISOString(),
  }).eq("id", reviewId).eq("status", "pending").select("id").maybeSingle();
  if (error || !data) finish("/shop/admin/reviews", "action-failed");
  finish("/shop/admin/reviews");
}

export async function signOutAdmin() {
  const supabase = await createServerSupabaseClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/shop/admin/login");
}

export async function updatePaymentSettings(form: FormData) {
  const { principal, supabase } = await requireStaff();
  if (principal.role !== "admin") redirect("/shop/admin?reason=admin-only");
  const method = text(form, "method", 10);
  const receivingNumber = optionalText(form, "receivingNumber", 32);
  const instructions = optionalText(form, "instructions", 500);
  const enabled = form.get("enabled") === "on";
  if ((method !== "bkash" && method !== "nagad") || receivingNumber === undefined || instructions === undefined
    || (enabled && (!receivingNumber || !instructions))) finish("/shop/admin/settings", "invalid");
  const { error } = await supabase.from("payment_method_settings").update({
    is_enabled: enabled, receiving_number: receivingNumber, customer_instructions: instructions,
    updated_by: principal.id,
  }).eq("method", method);
  if (error) finish("/shop/admin/settings", "save-failed");
  finish("/shop/admin/settings");
}

export async function updateDeliveryZone(form: FormData) {
  const { principal, supabase } = await requireStaff();
  if (principal.role !== "admin") redirect("/shop/admin?reason=admin-only");
  const id = optionalText(form, "id", 36);
  const code = text(form, "code", 80);
  const name = text(form, "name", 120);
  const coverage = optionalText(form, "coverage", 500);
  const charge = integer(form, "chargeBdt", 0, 1_000_000);
  const enabled = form.get("enabled") === "on";
  if (id === undefined || code === null || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(code) || !name || coverage === undefined
    || (enabled && charge === null)) finish("/shop/admin/settings", "invalid");
  const payload = { code, name, coverage_description: coverage, delivery_charge_bdt: charge, is_enabled: enabled };
  const query = id
    ? supabase.from("delivery_zones").update(payload).eq("id", id)
    : supabase.from("delivery_zones").insert(payload);
  const { error } = await query;
  if (error) finish("/shop/admin/settings", "save-failed");
  finish("/shop/admin/settings");
}


export async function setPrimaryProductImage(form: FormData) {
  const { supabase } = await requireStaff();
  const productId = text(form, "productId", 36);
  const imageId = text(form, "imageId", 36);
  if (!productId || !imageId) finish("/shop/admin/products", "invalid");
  const { error } = await supabase.rpc("set_primary_product_image", {
    p_product_id: productId,
    p_image_id: imageId,
  });
  if (error) finish(`/shop/admin/products/${productId}/images`, "image-failed");
  revalidatePath(`/shop/admin/products/${productId}/images`);
  revalidatePath(`/products`);
  revalidatePath("/shop");
  redirect(`/shop/admin/products/${productId}/images?result=primary-saved`);
}

export async function deleteProductImage(form: FormData) {
  const { supabase } = await requireStaff();
  const productId = text(form, "productId", 36);
  const imageId = text(form, "imageId", 36);
  if (!productId || !imageId) finish("/shop/admin/products", "invalid");
  const { data: image, error: readError } = await supabase.from("product_images")
    .select("id,product_id,storage_path").eq("id", imageId).eq("product_id", productId).maybeSingle();
  if (readError || !image) finish(`/shop/admin/products/${productId}/images`, "image-failed");
  // Remove the catalogue row first so an object-cleanup failure cannot leave a broken image URL public.
  const { error: rowError } = await supabase.from("product_images").delete().eq("id", imageId).eq("product_id", productId);
  if (rowError) finish(`/shop/admin/products/${productId}/images`, "image-row-delete-failed");
  const { error: storageError } = await supabase.storage.from("product-images").remove([image.storage_path]);
  const { data: remaining } = await supabase.from("product_images").select("id")
    .eq("product_id", productId).order("sort_order").limit(1);
  if (remaining?.[0]) {
    const { error: primaryError } = await supabase.rpc("set_primary_product_image", {
      p_product_id: productId, p_image_id: remaining[0].id,
    });
    if (primaryError) finish(`/shop/admin/products/${productId}/images`, "image-primary-repair-needed");
  }
  revalidatePath(`/shop/admin/products/${productId}/images`);
  revalidatePath("/shop");
  revalidatePath("/shop");
  redirect(`/shop/admin/products/${productId}/images?result=${storageError ? "image-orphan-cleanup" : "image-deleted"}`);
}


export async function updateCustomerFeedbackStatus(form: FormData) {
  const { principal, supabase } = await requireStaff();
  if (principal.role !== "admin") redirect("/shop/admin?reason=admin-only");

  const feedbackId = text(form, "feedbackId", 36);
  const status = text(form, "status", 20);
  if (!feedbackId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(feedbackId)
    || !status || !["new", "in_progress", "closed"].includes(status)) {
    finish("/shop/admin/feedback", "invalid");
  }

  const { data, error } = await supabase.from("customer_feedback").update({
    status,
    reviewed_by: principal.id,
    reviewed_at: status === "new" ? null : new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }).eq("id", feedbackId).select("id").maybeSingle();

  if (error || !data) finish("/shop/admin/feedback", "save-failed");
  finish("/shop/admin/feedback");
}
